import { useEffect, useState } from 'react';
/** Store listeners to allow updates outside of the hook */
const updateListeners = {};
/**
 * Custom hook to manage state synchronized with localStorage.
 * Value must by serializable to JSON.
 *
 * @template T - The type of the state value.
 * @param {string} key - The key under which the state is stored in localStorage.
 * @param {T} defaultValue - The default value to use if no value is found in localStorage.
 * @returns Returns a tuple containing the current state and a function to update the state.
 *
 * @example
 * const [value, setValue] = useLocalStorageState<string>('myKey', 'default');
 * setValue((oldValue) => 'newValue');
 */
export function useLocalStorageState(key, defaultValue) {
  const get = () => {
    const maybeValue = localStorage.getItem(key);
    if (maybeValue) {
      return JSON.parse(maybeValue);
    }
    return defaultValue;
  };
  const put = value => localStorage.setItem(key, JSON.stringify(value));
  const [state, setState] = useState(() => get());
  const set = updater => {
    const newValue = updater(state);
    put(newValue);
    setState(newValue);
  };
  // Listen to any updates to local storage
  useEffect(() => {
    const listener = newValue => set(() => newValue);
    updateListeners[key] ?? (updateListeners[key] = []);
    updateListeners[key].push(listener);
    return () => {
      updateListeners[key] = updateListeners[key].filter(it => it !== listener);
    };
  }, [key]);
  return [state, set];
}
/**
 * Update the value in local storage and notify all `useLocalStorageState` hooks
 *
 * @param key - local storage key
 * @param value - local storage value
 */
useLocalStorageState.update = (key, value) => {
  updateListeners[key]?.forEach(fn => fn(value));
};
