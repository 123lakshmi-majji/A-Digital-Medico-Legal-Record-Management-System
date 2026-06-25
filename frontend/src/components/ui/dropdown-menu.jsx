import * as React from 'react';
import { cn } from '../../lib/utils';

const DropdownMenuContext = React.createContext({ open: false, setOpen: () => {} });

function DropdownMenu({ children }) {
  const [open, setOpen] = React.useState(false);
  return <DropdownMenuContext.Provider value={{ open, setOpen }}>{children}</DropdownMenuContext.Provider>;
}

function DropdownMenuTrigger({ asChild, children }) {
  const { setOpen } = React.useContext(DropdownMenuContext);
  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, { onClick: () => setOpen((open) => !open) });
  }
  return <button onClick={() => setOpen((open) => !open)}>{children}</button>;
}

const DropdownMenuContent = React.forwardRef(({ className, align, ...props }, ref) => {
  const { open } = React.useContext(DropdownMenuContext);
  if (!open) return null;
  return (
    <div
      ref={ref}
      className={cn('absolute right-4 z-50 mt-2 min-w-40 rounded-md border bg-popover p-1 text-popover-foreground shadow-md', align === 'end' && 'right-4', className)}
      {...props}
    />
  );
});
DropdownMenuContent.displayName = 'DropdownMenuContent';

const DropdownMenuItem = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('relative flex cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-accent hover:text-accent-foreground', className)} {...props} />
));
DropdownMenuItem.displayName = 'DropdownMenuItem';

const DropdownMenuLabel = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('px-2 py-1.5 text-sm font-semibold', className)} {...props} />
));
DropdownMenuLabel.displayName = 'DropdownMenuLabel';

const DropdownMenuSeparator = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('-mx-1 my-1 h-px bg-muted', className)} {...props} />
));
DropdownMenuSeparator.displayName = 'DropdownMenuSeparator';

export { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator };
