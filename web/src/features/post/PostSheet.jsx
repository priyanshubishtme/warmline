import { useEffect, useState } from 'react';
import { Check, Loader2, ShieldCheck } from 'lucide-react';
import { Button, Field, Sheet, TextArea, TextInput } from '../../components/ui.jsx';
import ItemPicker from '../../components/ItemPicker.jsx';
import { SheetHead, WaitingArt } from '../../components/Ornaments.jsx';

const EMPTY = { kind: 'offer', item: 'blanket', zoneId: '', custom: false, customLocation: '', description: '', displayName: '', contact: '' };

export default function PostSheet({ open, onClose, meta, defaultName, defaultZone, defaultLandmark = null, onCreate, submitting }) {
  const [form, setForm] = useState({ ...EMPTY, zoneId: defaultZone || '' });
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!open) return;
    setForm((current) => ({ ...EMPTY, custom: defaultLandmark !== null, customLocation: defaultLandmark || '', displayName: defaultName, kind: current.kind, zoneId: defaultZone || current.zoneId || meta?.zones?.[0]?.id || '' }));
    setErrors({});
    setStep(0);
  }, [open, defaultZone, meta]);

  const set = (patch) => setForm((current) => ({ ...current, ...patch }));

  const submit = async (event) => {
    event.preventDefault();
    setErrors({});
    if (form.displayName.trim().length < 2) return setErrors({ displayName: 'Enter at least two characters.' });
    const { custom, customLocation, ...values } = form;
    if (custom && customLocation.trim().length < 3) return setErrors({ customLocation: 'Enter a public landmark.' });
    const result = await onCreate({ ...values, ...(custom && { customLocation }), contact: isOffer ? form.contact : '' });
    if (!result.ok && result.errors) setErrors(result.errors);
  };

  const isOffer = form.kind === 'offer';

  return (
    <Sheet
      open={open}
      onClose={() => !submitting && onClose()}
      eyebrow="New post"
      title={isOffer ? 'Give something away' : 'Ask for something'}
      footer={
        <div className="flex items-center justify-end gap-3 sm:justify-between">
          <p className="hidden items-center gap-1.5 text-[11.5px] sm:flex text-muted">
            <ShieldCheck size={12} /> Chat directly in Warmline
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
              {step === 0 ? 'Choose an item to offer or request.' : 'Add your area and a public description.'}
            </p>
          </div>
        </div>
        {step === 0 ? (
          <>
        <div className="grid grid-cols-2 gap-2 rounded-[16px] border border-line bg-surface-2 p-1">
          {[
            { value: 'offer', title: 'I can give', note: 'Offer a spare' },
            { value: 'request', title: 'I need', note: 'Ask the campus' }
          ].map((option) => {
            const active = form.kind === option.value;
            return (
              <button
                key={option.value} aria-pressed={active}
                type="button"
                onClick={() => set({ kind: option.value })}
                className={`rounded-[12px] px-3 py-2.5 text-left transition ${
                  active ? 'bg-ink text-paper shadow-sm' : 'hover:bg-surface/60'
                }`}
              >
                <span className="block text-[15px] font-semibold">{option.title}</span>
                <span className="block text-xs opacity-80">{option.note}</span>
              </button>
            );
          })}
        </div>

        <div>
          <p className="mb-3 font-display text-xl">{isOffer ? 'What can you share?' : 'What are you looking for?'}</p>
          <ItemPicker items={meta?.items || []} value={form.item} onChange={item => set({ item })} />
          <p className="mt-4 rounded-2xl bg-surface p-4 text-[13px] text-ink-2">
            {isOffer ? 'When someone claims your offer, open Yours to agree on a pickup time in chat.' :
              'After posting, open Matches and claim an offer to start chatting with its owner.'}
          </p>
          {errors.item ? <p className="mt-1.5 text-[11.5px] text-ember">{errors.item}</p> : null}
        </div>

          </>
        ) : (
          <>
        <Field label="Location" hint="Pick a campus zone or choose Others to add a public landmark." error={errors.zoneId}>
          <select
            aria-label="Location"
            value={form.custom ? 'other' : form.zoneId}
            onChange={e => set(e.target.value === 'other' ? { custom: true } : { custom: false, zoneId: e.target.value })}
            className="w-full rounded-[14px] border border-line bg-surface px-3.5 py-2.5 text-[13.5px] text-ink"
          >
            {meta?.zones?.map((zone) => (
              <option key={zone.id} value={zone.id}>
                {zone.label}
              </option>
            ))}
            <option value="other">Others — enter a landmark</option>
          </select>
        </Field>
        {form.custom && <div className="space-y-4 rounded-2xl border border-line bg-surface-2 p-4">
          <Field label="Public landmark" error={errors.customLocation} hint="Visible on the board. Leave out room numbers and contact details.">
            <TextInput aria-label="Public landmark" placeholder="e.g. North reading hall" value={form.customLocation}
              maxLength={60} onChange={e => set({ customLocation: e.target.value })} />
          </Field>
          <Field label="Nearest campus zone" hint="Distances are estimated from this zone.">
            <select aria-label="Nearest campus zone" className="w-full rounded-xl border border-line bg-surface p-3 text-sm"
              value={form.zoneId} onChange={e => set({ zoneId: e.target.value })}>
              {meta.zones.map(zone => <option key={zone.id} value={zone.id}>{zone.label}</option>)}
            </select>
          </Field>
        </div>}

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
          <Field label="Display name" error={errors.displayName}>
            <TextInput
              value={form.displayName}
              onChange={(e) => set({ displayName: e.target.value })}
              invalid={Boolean(errors.displayName)}
              placeholder="Rohit"
            />
          </Field>
          {isOffer && <Field
            label="Contact (optional)"
            error={errors.contact}
            hint="Shared only with the claimant. Leave blank for chat only."
          >
            <TextInput
              value={form.contact}
              onChange={(e) => set({ contact: e.target.value })}
              invalid={Boolean(errors.contact)}
              placeholder="@rohit.campus"
            />
          </Field>}
        </div>

        <p className="rounded-[14px] bg-surface-2 px-3.5 py-3 text-[11.5px] leading-relaxed text-muted">
          {isOffer
            ? 'Your offer closes after 72 hours or the first claim. Find the conversation in Yours.'
            : 'This request stays on the board for 48 hours. You can mark it as found from the Yours tab at any time.'}
        </p>
          </>
        )}
      </form>
    </Sheet>
  );
}
