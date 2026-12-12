# Extractable Components

## AppShell
- Source: src/components/AppShell.tsx
- Category: layout
- Description: Desktop sidebar, mobile navigation drawer, top utility header, and page content wrapper
- Extractable props: activeRoute (string), mobileNavOpen (boolean), propertyName (string)
- Hardcoded: navigation labels, icons, account controls, CSS classes

## Button
- Source: src/components/ui.tsx
- Category: basic
- Description: Shared action button with variants and sizes
- Extractable props: variant, size, loading, disabled
- Hardcoded: icon content, labels, CSS classes

## Card
- Source: src/components/ui.tsx
- Category: basic
- Description: Standard elevated content container
- Extractable props: className
- Hardcoded: CSS classes

## Input
- Source: src/components/ui.tsx
- Category: basic
- Description: Form input with label and validation message
- Extractable props: label, error, disabled
- Hardcoded: CSS classes

## Select
- Source: src/components/ui.tsx
- Category: basic
- Description: Form select with label
- Extractable props: label, disabled
- Hardcoded: options, CSS classes
