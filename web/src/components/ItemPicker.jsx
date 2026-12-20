import { Check, LayoutGrid } from 'lucide-react';
import ItemDrawing from './ItemDrawing.jsx';

export default function ItemPicker({ items, value, onChange, all = false }) {
  const choices = all ? [{ id: 'all', label: 'All items' }, ...items] : items;
  return <div className={'grid gap-2 ' + (all ? 'grid-cols-4 lg:grid-cols-8' : 'grid-cols-3 sm:grid-cols-4')}>
    {choices.map(item => {
      const active = value === item.id;
      return <button key={item.id} type="button" aria-pressed={active}
        onClick={() => onChange(all && active ? 'all' : item.id)}
        className={'group relative flex min-w-0 flex-col items-center gap-1 rounded-2xl border px-1 py-3 transition ' +
          (active ? 'border-ember bg-ember-soft text-ember ring-1 ring-ember' : 'border-line bg-surface text-ink-2 hover:border-ember hover:bg-paper')}>
        {active && <span className="absolute right-1 top-1 rounded-full bg-ember p-0.5 text-paper"><Check size={11}/></span>}
        <span className={'grid place-items-center transition-transform group-hover:-translate-y-1 ' +
          (all ? 'h-11 w-11 sm:h-16 sm:w-16' : 'h-14 w-14 sm:h-20 sm:w-20')}>
          {item.id === 'all' ? <LayoutGrid size={27} strokeWidth={1.5}/> : <ItemDrawing item={item.id}/>}
        </span>
        <span className="text-[11px] font-medium leading-tight sm:text-[13px]">{item.label}</span>
      </button>;
    })}
  </div>;
}
