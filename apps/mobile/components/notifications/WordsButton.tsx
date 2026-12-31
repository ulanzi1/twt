// A button whose words may take two lines — Story 5.15, the recipe of the poll pop-up. ⚠ `height="auto"` + `minH` + an own Text: a Tamagui Button cuts its
// label to one line on a phone, and Hindi at a large font needs more.

import { Button, Text } from 'tamagui'

export function WordsButton({ words, onPress, testID }: { words: string; onPress: () => void; testID: string }): React.ReactElement {
  return (
    <Button height="auto" minH={48} py="$2" noTextWrap onPress={onPress} accessibilityRole="button" accessibilityLabel={words} testID={testID}>
      <Text shrink={1} text="center" fontSize="$4" fontWeight="600">
        {words}
      </Text>
    </Button>
  )
}
