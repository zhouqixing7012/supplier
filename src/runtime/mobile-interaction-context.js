import { createContext, useContext, useEffect, useId, useRef } from 'react';

// Context identity and the hooks that consume it live together in the neutral runtime layer.
export const InteractionContext = createContext(null);

export function useInteraction() {
  return useContext(InteractionContext);
}

export function useBackLayer(active, close) {
  const layers = useInteraction()?.layers;
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!active || !layers) return;
    const entry = () => closeRef.current();
    layers.current.push(entry);
    return () => { layers.current = layers.current.filter(x => x !== entry); };
  }, [active, layers]);
}

export function useDirtyForm(data, active = true) {
  const context = useInteraction();
  const id = useId();
  const serialized = JSON.stringify(data);
  const old = context.forms.current.get(id);
  context.forms.current.set(id, { initial: !old || !old.active ? serialized : old.initial, value: serialized, active });
  useEffect(() => () => context.forms.current.delete(id), [context.forms, id]);
  return { accept: () => context.clean(id), leave: action => context.request(action, id) };
}
