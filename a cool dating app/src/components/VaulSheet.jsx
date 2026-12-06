import { Drawer } from 'vaul';

export default function VaulSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  maxHeight = 'max-h-[90dvh]',
}) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} shouldScaleBackground>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/45" />
        <Drawer.Content
          className={`fixed bottom-0 left-1/2 -translate-x-1/2 z-50 w-full max-w-[460px] ${maxHeight} bg-[#FFFFFF] rounded-t-[24px] border-t border-[#EAE7E2] flex flex-col focus:outline-none safe-pb`}
        >
          {/* iOS Drag Handle */}
          <div className="pt-3 pb-2 flex justify-center shrink-0">
            <div className="w-10 h-1 rounded-full bg-[#D8D4CE]" />
          </div>

          {title ? (
            <Drawer.Title className="sr-only">{title}</Drawer.Title>
          ) : (
            <Drawer.Title className="sr-only">Bottom sheet</Drawer.Title>
          )}
          {description ? (
            <Drawer.Description className="sr-only">{description}</Drawer.Description>
          ) : (
            <Drawer.Description className="sr-only">Sheet content</Drawer.Description>
          )}

          {children}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
