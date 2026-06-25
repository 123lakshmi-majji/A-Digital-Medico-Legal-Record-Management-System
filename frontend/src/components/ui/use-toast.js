import * as React from 'react';

const listeners = [];
let memoryState = { toasts: [] };

function dispatch(toast) {
  memoryState = {
    toasts: [{ id: String(Date.now()), open: true, ...toast }, ...memoryState.toasts].slice(0, 3)
  };
  listeners.forEach((listener) => listener(memoryState));
}

function toast(props) {
  dispatch(props);
}

function useToast() {
  const [state, setState] = React.useState(memoryState);

  React.useEffect(() => {
    listeners.push(setState);
    return () => {
      const index = listeners.indexOf(setState);
      if (index > -1) listeners.splice(index, 1);
    };
  }, []);

  return { ...state, toast };
}

export { useToast, toast };
