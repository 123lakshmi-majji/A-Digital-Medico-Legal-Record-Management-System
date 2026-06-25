import * as React from 'react';
import { Check } from 'lucide-react';
import { cn } from '../../lib/utils';

const Checkbox = React.forwardRef(({ className, checked, onCheckedChange, onChange, ...props }, ref) => (
  <label className="inline-flex items-center">
    <input
      ref={ref}
      type="checkbox"
      className="peer sr-only"
      checked={checked}
      onChange={(event) => {
        onChange?.(event);
        onCheckedChange?.(event.target.checked);
      }}
      {...props}
    />
    <span
      className={cn(
        'flex h-4 w-4 items-center justify-center rounded-sm border border-primary shadow peer-checked:bg-primary peer-checked:text-primary-foreground',
        className
      )}
    >
      <Check className="h-3 w-3 opacity-0 peer-checked:opacity-100" />
    </span>
  </label>
));

Checkbox.displayName = 'Checkbox';

export { Checkbox };
