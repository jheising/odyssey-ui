# Odyssey UI
A react-native/react-native web UI for building retro sci-fi user interfaces inspired by Blade Runner and
2001 Space Odyssey. A very early work in progress.

```
yarn install
yarn storybook
```

## Design rules

- **A cut corner means it can be pressed.** The notched bottom-right corner belongs to interactive
  controls only: `Button`, `Switch`, `Input`. Anything that only shows something, such as a `Tag`, a
  status word or a heading, keeps all four corners. In both packages `Chip` is a plain block unless
  it is given `notched`.
- **A button's label has the same room on every side.** The space to the left and right of the
  label equals the space above and below its capitals.

https://github.com/jheising/odyssey-ui/assets/346625/6d7f5932-5f86-4987-bf14-14c1a4dfa9af

