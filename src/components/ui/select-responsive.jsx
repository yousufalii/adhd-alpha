import * as React from "react";
import { useMediaQuery } from "@/components/hooks/use-media-query";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from "@/components/ui/select";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function SelectResponsive({ 
  value, 
  onValueChange, 
  placeholder, 
  children,
  label,
  description,
  className 
}) {
  const [open, setOpen] = React.useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");

  if (isDesktop) {
    return (
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger className={className}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>{children}</SelectContent>
      </Select>
    );
  }

  // Extract items from children
  const items = React.Children.toArray(children).flatMap((child) => {
    if (child.type === SelectGroup) {
      return React.Children.toArray(child.props.children).filter(
        (c) => c.type === SelectItem
      );
    }
    return child.type === SelectItem ? [child] : [];
  });

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button variant="outline" className={cn("w-full justify-start", className)}>
          {value 
            ? items.find((item) => item.props.value === value)?.props.children 
            : placeholder}
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader className="text-left">
          <DrawerTitle>{label || placeholder}</DrawerTitle>
          {description && <DrawerDescription>{description}</DrawerDescription>}
        </DrawerHeader>
        <div className="px-4 pb-4 max-h-[60vh] overflow-y-auto">
          <div className="space-y-1">
            {items.map((item) => (
              <button
                key={item.props.value}
                onClick={() => {
                  onValueChange(item.props.value);
                  setOpen(false);
                }}
                className={cn(
                  "w-full flex items-center justify-between px-4 py-3 rounded-lg text-left transition-colors",
                  value === item.props.value
                    ? "bg-violet-50 text-violet-900 dark:bg-violet-950 dark:text-violet-100"
                    : "hover:bg-slate-50 dark:hover:bg-slate-800"
                )}
              >
                <span>{item.props.children}</span>
                {value === item.props.value && (
                  <Check className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                )}
              </button>
            ))}
          </div>
        </div>
        <DrawerFooter>
          <DrawerClose asChild>
            <Button variant="outline">Close</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}