import { useEffect, useState } from 'react';
import { Check, Loader2, ShieldCheck } from 'lucide-react';
import { Button, Field, Sheet, TextArea, TextInput } from '../../components/ui.jsx';
import ItemArt from '../../components/ItemArt.jsx';
import { SheetHead, WaitingArt } from '../../components/Ornaments.jsx';

const EMPTY = { kind: 'offer', item: 'blanket', zoneId: '', description: '', displayName: '', contact: '' };

export default function PostSheet({ open, onClose, meta, defaultZone, onCreate, submitting }) {
  const [form, setForm] = useState({ ...EMPTY, zoneId: defaultZone || '' });
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!open) return;
    setForm((current) => ({ ...EMPTY, kind: current.kind, zoneId: defaultZone || current.zoneId || meta?.zones?.[0]?.id || '' }));
    setErrors({});
    setStep(0);
  }, [open, defaultZone, meta]);

  const set = (patch) => setForm((current) => ({ ...current, ...patch }));

  const submit = async (event) => {
    event.preventDefault();
    setErrors({});
    const result = await onCreate(form);
    if (!result.ok && result.errors) setErrors(result.errors);
  };

  const isOffer = form.kind === 'offer';

  return (
    <Sheet
      open={open}
      onClose={onClose}
      eyebrow="New post"
      title={isOffer ? 'Give something away' : 'Ask for something'}
      footer={
        <div className="flex items-center justify-end gap-3 sm:justify-between">
          <p className="hidden items-center gap-1.5 text-[11.5px] sm:flex text-muted">
            <ShieldCheck size={12} /> Contact details stay private until a claim
          </p>
          {step === 0 ? (
            <Button type="button" onClick={() => setStep(1)}>
              Continue
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" onClick={() => setStep(0)}>
                Back
              </Button>
              <Button type="submit" form="post-form" disabled={submitting}>
                {submitting ? <WaitingArt kind="steam" className="h-4 w-4" /> : <Check size={15} />}
                {isOffer ? 'Post offer' : 'Post request'}
              </Button>
            </div>
          )}
        </div>
      }
    >
      <form id="post-form" onSubmit={submit} className="space-y-5">
        <div className="flex items-center gap-3">
          <SheetHead step={step + 1} className="h-11 w-11 shrink-0" />
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-muted">
              {step === 0 ? 'Step one of two · what' : 'Step two of two · where and who'}
            </p>
            <p className="mt-0.5 text-[12.5px] text-ink-2">
              {step === 0 ? 'Choose an item to offer or request.' : 'Where it is, and how to reach you.'}
            </p>
          </div>
        </div>
        {step === 0 ? (
          <>
        <div className="grid grid-cols-2 gap-2 rounded-[16px] border border-line bg-surface-2 p-1">
          {[
            { value: 'offer', title: 'I can give', note: 'You have a spare' },
            { value: 'request', title: 'I need', note: 'Ask the campus' }
          ].map((option) => {
            const active = form.kind === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => set({ kind: option.value })}
                className={`rounded-[12px] px-3 py-2.5 text-left transition ${
                  active ? 'bg-surface shadow-sm' : 'hover:bg-surface/60'
                }`}
              >
                <span className="block text-[13px] font-semibold">{option.title}</span>
                <span className="block text-[11px] text-muted">{option.note}</span>
              </button>
            );
          })}
        </div>

        <div>
          <span className="mb-2 block text-[12px] font-medium text-ink-2">What is it</span>
          <div className="grid grid-cols-4 gap-2">
            {meta?.items?.map((item) => {
              const active = form.item === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => set({ item: item.id })}
                  className={`flex flex-col items-center gap-1.5 rounded-[14px] border p-2 text-center transition ${
                    active ? 'border-ink bg-surface' : 'border-line bg-surface hover:border-line-strong'
                  }`}
                >
                  <ItemArt item={item.id} category={item.category} size="tile" className="!h-10 !w-10 !rounded-xl" />
                  <span className="text-[10.5px] leading-tight text-ink-2">{item.label}</span>
                </button>
              );
            })}
          </div>
          {errors.item ? <p className="mt-1.5 text-[11.5px] text-ember">{errors.item}</p> : null}
        </div>

          </>
        ) : (
          <>
        <Field label="Nearest zone" hint="A hostel or landmark. Never a room number." error={errors.zoneId}>
          <select
            value={form.zoneId}
            onChange={(e) => set({ zoneId: e.target.value })}
            className="w-full rounded-[14px] border border-line bg-surface px-3.5 py-2.5 text-[13.5px] text-ink"
          >
            {meta?.zones?.map((zone) => (
              <option key={zone.id} value={zone.id}>
                {zone.label}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label={isOffer ? 'Describe it' : 'What do you need'}
          error={errors.description}
          counter={`${form.description.length}/280`}
          hint="Public description. Leave out contact details and room numbers."
        >
          <TextArea
            rows={4}
            maxLength={280}
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
            invalid={Boolean(errors.description)}
            placeholder={
              isOffer
                ? 'Washed wool blanket, single bed size. Can hand it over at the hostel gate after 6.'
                : 'Room heater died and my blanket is thin. Need something warm for the next few nights.'
            }
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your name" error={errors.displayName}>
            <TextInput
              value={form.displayName}
              onChange={(e) => set({ displayName: e.target.value })}
              invalid={Boolean(errors.displayName)}
              placeholder="Rohit"
            />
          </Field>
          <Field
            label="How to reach you"
            error={errors.contact}
            hint="Chat handle or email. Phone numbers are refused."
          >
            <TextInput
              value={form.contact}
              onChange={(e) => set({ contact: e.target.value })}
              invalid={Boolean(errors.contact)}
              placeholder="@rohit.campus"
            />
          </Field>
        </div>

        <p className="rounded-[14px] bg-surface-2 px-3.5 py-3 text-[11.5px] leading-relaxed text-muted">
          {isOffer
            ? 'This offer stays on the board for 72 hours. The first person to claim it gets your contact, you get theirs, and it leaves the board.'
            : 'This request stays on the board for 48 hours. You can mark it as found from the Yours tab at any time.'}
        </p>
          </>
        )}
      </form>
    </Sheet>
  );
}
