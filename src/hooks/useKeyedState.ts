import { useState, type Dispatch, type SetStateAction } from 'react';

/** Reset a local draft when its source changes, without remounting the surrounding UI. */
export function useKeyedState<T>(
  keys: readonly unknown[],
  initial: T | (() => T),
): [T, Dispatch<SetStateAction<T>>] {
  const [source, setSource] = useState(keys);
  const [value, setValue] = useState(initial);

  if (keys.length !== source.length || keys.some((key, i) => !Object.is(key, source[i]))) {
    setSource(keys);
    setValue(initial);
  }

  return [value, setValue];
}
