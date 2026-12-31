import { Button, Text } from 'tamagui'

/**
 * A button whose words may take two lines: a bank's name has any length, and people enlarge their letters. A Tamagui `Button` cuts a plain text
 * child to one line. One that cannot be pressed is pale: by its shape alone it looks as if it could. ⛔ Only a device shows either: the render tests mock Tamagui.
 */
export function WideButton({ label, ...props }: { label: string } & Omit<React.ComponentProps<typeof Button>, 'children'>): React.ReactElement {
  return (
    <Button height="auto" minH={44} py="$2" noTextWrap opacity={props.disabled ? 0.5 : 1} {...props}>
      <Text shrink={1} text="center" fontFamily="$body" fontSize="$3" color="$color">
        {label}
      </Text>
    </Button>
  )
}
