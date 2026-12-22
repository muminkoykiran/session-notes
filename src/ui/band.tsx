import type { EngineInterface, RenderInput } from 'claude-code'

import type { Messages } from '../i18n'

/**
 * The row above the prompt: only a right-aligned, dim button. Note text is
 * deliberately never drawn here.
 */
export function drawBand(
  $: EngineInterface,
  e: RenderInput<'AbovePrompt'>,
  messages: Messages,
  count: number,
  onOpen: () => Promise<void>,
) {
  const { Box, Button } = $.ui.resolve(e)

  return (
    <Box justifyContent="flex-end">
      <Button
        key="show-all"
        plain
        dimColor
        label={messages.showAll(count)}
        onPress={onOpen}
      />
    </Box>
  )
}
