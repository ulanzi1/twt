// Story 3.16 (AC 16; code review R9) — the flow's one button: ≥ 48 dp, a (long Hindi) label that WRAPS — `noTextWrap` + its own
// `Text` ([[project_tamagui_button_text_one_line]]) — and an explicit `accessible` so the label is a real accessibility element
// (family 13 (a)). Its own module so a screen that only needs the button (the KYC step's entry points) does not load the camera.

import { Button, Spinner, Text } from 'tamagui'

export function BigButton(props: {
  readonly label: string
  readonly onPress: () => void
  readonly busy?: boolean
  readonly accent?: boolean
  /** Story 13.9 — a filled button without the accent: two choices of EQUAL weight, both plainly buttons (the emulator pass: the bare one reads as text). */
  readonly solid?: boolean
  readonly disabled?: boolean
  readonly testID?: string
}) {
  return (
    <Button
      testID={props.testID}
      theme={props.accent === true ? 'accent' : undefined}
      chromeless={props.accent !== true && props.solid !== true}
      height="auto"
      minH={56}
      py="$3"
      noTextWrap
      disabled={props.disabled === true || props.busy === true}
      accessible
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilityState={{ disabled: props.disabled === true || props.busy === true, busy: props.busy === true }}
      onPress={props.onPress}
    >
      {props.busy === true ? <Spinner /> : <Text text="center">{props.label}</Text>}
    </Button>
  )
}
