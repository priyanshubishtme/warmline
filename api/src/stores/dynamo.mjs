import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { ITEMS } from '../core/catalog.mjs';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand
} from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({});
const doc = DynamoDBDocumentClient.from(client, {
  marshallOptions: { removeUndefinedValues: true }
});

const PK = 'POST';

/**
 * DynamoDB store.
 *
 * Table keys
 *   pk = "POST"                 (single logical collection)
 *   sk = post id
 * GSI1 - the board index, so listing never scans:
 *   gsi1pk = "STATUS#<status>#ITEM#<item>"
 *   gsi1sk = "EXP#<expiresAt>#<id>"     (lexicographic ISO timestamp keeps the sort)
 * TTL attribute `ttl` (epoch seconds) lets DynamoDB delete dead posts for free;
 * reads still filter on expiresAt because TTL deletion is best-effort.
 */
export class DynamoStore {
  constructor({ tableName = process.env.TABLE_NAME } = {}) {
    if (!tableName) throw new Error('TABLE_NAME is not set');
    this.tableName = tableName;
  }

  key(post) {
    return { pk: PK, sk: post.id };
  }

  toItem(post) {
    return {
      ...this.key(post),
      ...post,
      gsi1pk: `STATUS#${post.status}#ITEM#${post.item}`,
      gsi1sk: `EXP#${post.expiresAt}#${post.id}`,
      ttl: Math.floor(new Date(post.expiresAt).getTime() / 1000) + 6 * 3600
    };
  }

  fromItem(item) {
    if (!item) return null;
    const { pk, sk, gsi1pk, gsi1sk, ttl, ...post } = item;
    return post;
  }

  async get(id) {
    const res = await doc.send(new GetCommand({ TableName: this.tableName, ConsistentRead: true, Key: { pk: PK, sk: id } }));
    return this.fromItem(res.Item);
  }

  async remember(profile, post, token, role) {
    const at = role === 'owner' ? post.createdAt : post.claimedBy.at;
    await doc.send(new PutCommand({
      TableName: this.tableName,
      Item: {
        pk: 'PROFILE#' + profile, sk: at + '#' + post.id,
        ttl: this.toItem(post).ttl,
        entry: { id: post.id, token, role, item: post.item, kind: post.kind,
          displayName: role === 'owner' ? post.displayName : post.claimedBy.displayName }
      }
    }));
  }

  async profileEntries(profile) {
    const result = await doc.send(new QueryCommand({
      TableName: this.tableName,
      KeyConditionExpression: 'pk = :profile',
      ExpressionAttributeValues: { ':profile': 'PROFILE#' + profile, ':now': Math.floor(Date.now() / 1000) },
      FilterExpression: '#ttl > :now',
      ExpressionAttributeNames: { '#ttl': 'ttl' },
      ConsistentRead: true, ScanIndexForward: false, Limit: 40
    }));
    return result.Items.map(row => row.entry);
  }

  async complete(id, now) {
    await doc.send(new UpdateCommand({
      TableName: this.tableName, Key: { pk: PK, sk: id },
      ConditionExpression: 'attribute_exists(claimedBy)',
      UpdateExpression: 'SET completedAt = if_not_exists(completedAt, :now)',
      ExpressionAttributeValues: { ':now': now.toISOString() }
    }));
  }

  async create(post) {
    await doc.send(
      new PutCommand({
        TableName: this.tableName,
        Item: this.toItem(post),
        ConditionExpression: 'attribute_not_exists(sk)'
      })
    );
    return post;
  }

  async listCandidates({ itemIds = null } = {}) {
    // The board index is partitioned per item, so an unfiltered board is a
    // fan-out over the seven item partitions instead of a table scan.
    const partitions = itemIds ?? ITEMS.map((i) => i.id);
    const nowIso = new Date().toISOString();
    const results = [];

    await Promise.all(
      partitions.map(async (item) => {
        let ExclusiveStartKey;
        do {
          const res = await doc.send(
            new QueryCommand({
              TableName: this.tableName,
              IndexName: 'gsi1',
              KeyConditionExpression: 'gsi1pk = :pk AND gsi1sk > :now',
              ExpressionAttributeValues: {
                ':pk': `STATUS#open#ITEM#${item}`,
                ':now': `EXP#${nowIso}`
              },
              ScanIndexForward: false,
              Limit: 100,
              ExclusiveStartKey
            })
          );
          for (const row of res.Items || []) results.push(this.fromItem(row));
          ExclusiveStartKey = res.LastEvaluatedKey;
        } while (ExclusiveStartKey);
      })
    );

    results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return results;
  }

  async claim(id, claimer, now = new Date()) {
    try {
      const res = await doc.send(
        new UpdateCommand({
          TableName: this.tableName,
          Key: { pk: PK, sk: id },
          ConditionExpression: 'attribute_exists(sk) AND #status = :open AND expiresAt > :now AND attribute_not_exists(claimedBy)',
          UpdateExpression:
            'SET #status = :claimed, claimedBy = :claimer, claimerToken = :token, gsi1pk = :claimedPk',
          ExpressionAttributeNames: { '#status': 'status' },
          ExpressionAttributeValues: {
            ':open': 'open',
            ':now': now.toISOString(),
            ':claimed': 'claimed',
            ':claimer': { displayName: claimer.displayName, contact: claimer.contact, at: now.toISOString() },
            ':token': claimer.token,
            ':claimedPk': 'STATUS#claimed'
          },
          ReturnValues: 'ALL_NEW'
        })
      );
      return { ok: true, post: this.fromItem(res.Attributes) };
    } catch (err) {
      if (err.name === 'ConditionalCheckFailedException') {
        const existing = await this.get(id);
        if (!existing) return { ok: false, reason: 'not_found' };
        if (existing.expiresAt <= now.toISOString()) return { ok: false, reason: 'expired' };
        if (existing.claimedBy) return { ok: false, reason: 'already_claimed', post: existing };
        return { ok: false, reason: 'not_open', post: existing };
      }
      throw err;
    }
  }

  /**
   * Thread items live in the same table under their own partition:
   *   pk = "THREAD#<postId>", sk = "<ISO timestamp>#<message id>"
   * Messages share the parent post’s cleanup deadline.
   */
  async appendMessage(postId, message, expiresAt) {
    await doc.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          pk: `THREAD#${postId}`,
          sk: `${message.at}#${message.id}`,
          ttl: Math.floor(Date.parse(expiresAt) / 1000) + 6 * 3600,
          ...message
        }
      })
    );
    return message;
  }

  async listMessages(postId) {
    const res = await doc.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'pk = :pk',
        ExpressionAttributeValues: { ':pk': `THREAD#${postId}` },
        ConsistentRead: true,
        ScanIndexForward: false,
        Limit: 200
      })
    );
    return (res.Items || []).reverse().map(({ pk, sk, ttl, ...message }) => message);
  }

  async resolve(id, now = new Date()) {
    try {
      const res = await doc.send(
        new UpdateCommand({
          TableName: this.tableName,
          Key: { pk: PK, sk: id },
          ConditionExpression: 'attribute_exists(sk) AND #status = :open AND expiresAt > :now',
          UpdateExpression: 'SET #status = :resolved, resolvedAt = :now REMOVE gsi1pk, gsi1sk',
          ExpressionAttributeNames: { '#status': 'status' },
          ExpressionAttributeValues: { ':open': 'open', ':resolved': 'resolved', ':now': now.toISOString() },
          ReturnValues: 'ALL_NEW'
        })
      );
      return { ok: true, post: this.fromItem(res.Attributes) };
    } catch (err) {
      if (err.name === 'ConditionalCheckFailedException') {
        const existing = await this.get(id);
        if (!existing) return { ok: false, reason: 'not_found' };
        return { ok: false, reason: 'not_open', post: existing };
      }
      throw err;
    }
  }
}
