import { Tabs as TabsRoot, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

/**
 * Tabs — controlled tab bar. `items` = [{ value, label, content }].
 * Parent owns `value` / `onValueChange` state.
 */
export function Tabs({ items, value, onValueChange, className }) {
  return (
    <TabsRoot value={value} onValueChange={onValueChange} className={className}>
      <TabsList className="flex-wrap">
        {items.map((item) => (
          <TabsTrigger key={item.value} value={item.value}>
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {items.map((item) => (
        <TabsContent key={item.value} value={item.value} className="mt-4">
          {item.content}
        </TabsContent>
      ))}
    </TabsRoot>
  );
}
