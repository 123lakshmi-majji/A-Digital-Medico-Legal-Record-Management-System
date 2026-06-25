import * as React from 'react';
import { cn } from '../../lib/utils';

const PopoverContext = React.createContext({ open: false, setOpen: () => {} });

function Popover({ open, onOpenChange, children }) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const currentOpen = open ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  return <PopoverContext.Provider value={{ open: currentOpen, setOpen }}>{children}</PopoverContext.Provider>;
}

function PopoverTrigger({ asChild, children }) {
  const { setOpen } = React.useContext(PopoverContext);
  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, { onClick: () => setOpen((open) => !open) });
  }
  return <button onClick={() => setOpen((open) => !open)}>{children}</button>;
}

const PopoverContent = React.forwardRef(({ className, align, ...props }, ref) => {
  const { open } = React.useContext(PopoverContext);
  if (!open) return null;
  return (
    <div
      ref={ref}
      className={cn('absolute right-4 z-50 mt-2 rounded-md border bg-popover text-popover-foreground shadow-md outline-none', align === 'end' && 'right-4', className)}
      {...props}
    />
  );
});
PopoverContent.displayName = 'PopoverContent';

export { Popover, PopoverTrigger, PopoverContent };
