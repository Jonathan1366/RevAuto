"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectMenuOption<T extends string> {
  value: T;
  label: string;
}

export function SelectMenu<T extends string>({
  value,
  options,
  onValueChange,
  ariaLabel,
  className,
}: {
  value: T;
  options: readonly SelectMenuOption<T>[];
  onValueChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  const selected = options.find((option) => option.value === value) ?? options[0];

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        className={cn("select-menu-trigger", className)}
        aria-label={ariaLabel}
      >
        <span>{selected.label}</span>
        <ChevronDown aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="select-menu-content"
          sideOffset={7}
          align="end"
          collisionPadding={12}
        >
          {options.map((option) => (
            <DropdownMenu.Item
              key={option.value}
              className="select-menu-item"
              onSelect={() => onValueChange(option.value)}
              data-selected={option.value === value ? "" : undefined}
            >
              <span>{option.label}</span>
              {option.value === value && <Check aria-hidden="true" />}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
