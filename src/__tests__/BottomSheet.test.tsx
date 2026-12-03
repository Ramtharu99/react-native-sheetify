import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import { Text, View } from 'react-native';
import {
  sheetManager,
  SheetFlatList,
  SheetHeaderButton,
  SheetScrollView,
  BottomSheet,
  useBottomSheet,
} from '..';
import type { BottomSheetProps, BottomSheetRef } from '..';
import { sheetStack } from '../utils/sheetStack';

const layout = (height: number) => ({
  nativeEvent: { layout: { x: 0, y: 0, width: 400, height } },
});

/** Lets pending messages between the threads arrive. */
const flush = () =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(1000);
  });

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

async function setup(props: BottomSheetProps = {}) {
  const ref = createRef<BottomSheetRef>();
  const events: string[] = [];
  const element = (extra: BottomSheetProps = {}) => (
    <BottomSheet
      ref={ref}
      testID="sheet"
      snapPoints={['25%', '50%', '90%']}
      onOpen={() => events.push('open')}
      onClose={() => events.push('close')}
      onChange={(index) => events.push(`change ${index}`)}
      onAnimate={(from, to) => events.push(`animate ${from} ${to}`)}
      onDismiss={(reason) => events.push(`dismiss ${reason}`)}
      {...props}
      {...extra}
    >
      {props.children ?? <Text>Content</Text>}
    </BottomSheet>
  );
  const view = await render(element());
  const measure = async () => {
    const container = screen.getByTestId('sheet-container');
    await fireEvent(container, 'layout', layout(800));
    await flush();
  };
  const run = async (action: () => void) => {
    await act(async () => action());
    await flush();
  };
  return {
    ref,
    events,
    measure,
    run,
    update: async (extra: BottomSheetProps) => {
      await view.rerender(element(extra));
      await flush();
    },
    /** Returns what happened since the last call. */
    take: () => events.splice(0),
  };
}

it('opens, moves and closes, with every event reported once', async () => {
  const { ref, measure, run, take } = await setup();
  expect(screen.queryByText('Content')).toBeNull();
  expect(ref.current?.isOpen()).toBe(false);

  await run(() => ref.current?.open());
  await measure();
  expect(screen.getByText('Content')).toBeTruthy();
  expect(take()).toEqual(['animate -1 0', 'change 0', 'open']);
  expect(ref.current?.getCurrentPosition()).toBe(200);

  await run(() => ref.current?.open());
  expect(take()).toEqual([]);

  await run(() => ref.current?.expand());
  expect(take()).toEqual(['animate 0 2', 'change 2']);
  await run(() => ref.current?.snapToIndex(1));
  expect(ref.current?.getCurrentIndex()).toBe(1);
  await run(() => ref.current?.collapse());
  expect(ref.current?.getCurrentIndex()).toBe(0);
  await run(() => ref.current?.snapToPosition('75%'));
  expect(ref.current?.getCurrentPosition()).toBe(600);
  take();

  await run(() => ref.current?.close());
  expect(take()).toEqual(['animate 2 -1', 'change -1', 'close']);
  expect(screen.queryByText('Content')).toBeNull();
});

it('reports why the user dismissed the sheet', async () => {
  const { ref, measure, run, take } = await setup({
    header: { title: 'Title', showCloseButton: true },
  });
  await run(() => ref.current?.open());
  await measure();
  await fireEvent.press(screen.getByTestId('sheet-backdrop'));
  await flush();
  expect(take()).toContain('dismiss backdrop');

  await run(() => ref.current?.open(1));
  await measure();
  expect(ref.current?.getCurrentIndex()).toBe(1);
  await fireEvent.press(screen.getByLabelText('Close'));
  await flush();
  expect(take().slice(-2)).toEqual(['dismiss closeButton', 'close']);
});

it('ignores the backdrop when closeOnBackdropPress is off', async () => {
  const { ref, measure, run } = await setup({ closeOnBackdropPress: false });
  await run(() => ref.current?.open());
  await measure();
  await fireEvent.press(screen.getByTestId('sheet-backdrop'));
  await flush();
  expect(ref.current?.isOpen()).toBe(true);
});

it('follows the visible prop', async () => {
  const { measure, update, take } = await setup({ visible: true });
  await measure();
  expect(take()).toEqual(['animate -1 0', 'change 0', 'open']);
  await update({ visible: false });
  expect(take()).toEqual(['animate 0 -1', 'change -1', 'close']);
});

it('can close before it was measured', async () => {
  const { ref, run, take } = await setup();
  await run(() => {
    ref.current?.open();
    ref.current?.close();
  });
  expect(ref.current?.isOpen()).toBe(false);
  expect(screen.queryByText('Content')).toBeNull();
  expect(take()).toEqual(['close']);
});

it('opens persistent sheets on mount, without a backdrop', async () => {
  const { measure, ref } = await setup({ modal: false });
  await measure();
  expect(ref.current?.isOpen()).toBe(true);
  expect(screen.queryByTestId('sheet-backdrop')).toBeNull();
});

it('keeps its index when the snap points or the screen change', async () => {
  const { ref, measure, run, update, take } = await setup();
  await run(() => ref.current?.open(1));
  await measure();
  take();
  await update({ snapPoints: ['25%', '60%'] });
  expect(ref.current?.getCurrentPosition()).toBe(480);
  await fireEvent(screen.getByTestId('sheet-container'), 'layout', layout(400));
  await flush();
  expect(ref.current?.getCurrentPosition()).toBe(240);
  expect(take()).toEqual([]);
});

it('renders custom parts as elements, functions and components', async () => {
  const Handle = () => {
    useBottomSheet();
    return <Text>Handle</Text>;
  };
  const { ref, measure, run } = await setup({
    handleComponent: <Handle />,
    headerComponent: ({ onClosePress }) => (
      <Text onPress={onClosePress}>Header</Text>
    ),
    backdropComponent: <View testID="custom-backdrop" />,
  });
  await run(() => ref.current?.open());
  await measure();
  expect(screen.getByText('Handle')).toBeTruthy();
  expect(screen.getByTestId('custom-backdrop')).toBeTruthy();
  await fireEvent.press(screen.getByText('Header'));
  await flush();
  expect(ref.current?.isOpen()).toBe(false);
});

it('has header buttons that respond to presses', async () => {
  const onPress = jest.fn();
  const { ref, measure, run } = await setup({
    header: {
      title: 'Title',
      leftComponent: (
        <SheetHeaderButton onPress={onPress}>Sort</SheetHeaderButton>
      ),
      rightComponent: (
        <SheetHeaderButton disabled onPress={onPress}>
          Save
        </SheetHeaderButton>
      ),
    },
  });
  await run(() => ref.current?.open());
  await measure();
  await fireEvent.press(screen.getByText('Sort'));
  await fireEvent.press(screen.getByText('Save'));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('renders scrollables', async () => {
  const { ref, measure, run } = await setup({
    children: (
      <>
        <SheetScrollView>
          <Text>In a ScrollView</Text>
        </SheetScrollView>
        <SheetFlatList
          data={['In a FlatList']}
          renderItem={({ item }) => <Text>{item}</Text>}
        />
      </>
    ),
  });
  await run(() => ref.current?.open());
  await measure();
  expect(screen.getByText('In a ScrollView')).toBeTruthy();
  expect(screen.getByText('In a FlatList')).toBeTruthy();
});

const Named = ({ name, children, ...props }: BottomSheetProps) => (
  <BottomSheet {...props} name={name} testID={name} snapPoints={[200]}>
    <Text>Sheet {name}</Text>
    {children}
  </BottomSheet>
);

async function openNamed(name: string) {
  await act(async () => sheetManager.open(name));
  await fireEvent(
    screen.getByTestId(`${name}-container`, { includeHiddenElements: true }),
    'layout',
    layout(800)
  );
  await flush();
}

const closeNamed = async (name: string) => {
  await act(async () => sheetManager.close(name));
  await flush();
};

/** What Android does, which sends the button to the modal. */
const pressBack = async () => {
  await act(async () => sheetStack.pressBack());
  await flush();
};

it('manages nested sheets', async () => {
  await render(
    <Named name="a">
      <Named name="b" />
    </Named>
  );
  await openNamed('a');
  await openNamed('b');
  expect(sheetManager.getOpenCount()).toBe(2);
  await act(async () => sheetManager.closeTop());
  await flush();
  expect(screen.queryByText('Sheet b')).toBeNull();
  expect(screen.getByText('Sheet a')).toBeTruthy();
  await act(async () => sheetManager.closeAll());
  await flush();
  expect(screen.queryByText('Sheet a')).toBeNull();
  expect(sheetManager.getOpenCount()).toBe(0);
});

it('keeps a sheet open when the one it was opened on top of closes', async () => {
  const view = await render(
    <>
      <Named key="a" name="a" />
      <Named key="b" name="b" />
    </>
  );
  await openNamed('a');
  await openNamed('b');
  await closeNamed('a');
  expect(screen.queryByText('Sheet a')).toBeNull();
  expect(screen.getByText('Sheet b')).toBeTruthy();

  // Opening it again puts it on top.
  await openNamed('a');
  await closeNamed('a');
  expect(screen.getByText('Sheet b')).toBeTruthy();

  // The modal belongs to the first sheet, which now disappears completely.
  await view.rerender(
    <>
      <Named key="b" name="b" />
    </>
  );
  await flush();
  expect(screen.getByText('Sheet b')).toBeTruthy();
  await closeNamed('b');
  expect(screen.queryByText('Sheet b')).toBeNull();
});

it('opens a sheet from the onClose of another one', async () => {
  await render(
    <>
      <Named name="a" onClose={() => sheetManager.open('b')} />
      <Named name="b" />
    </>
  );
  await openNamed('a');
  await closeNamed('a');
  expect(screen.queryByText('Sheet a')).toBeNull();
  expect(screen.getByText('Sheet b')).toBeTruthy();
});

it('closes the sheet on top with the back button', async () => {
  await render(
    <>
      <Named name="a" closeOnBackPress={false} />
      <Named name="b" />
    </>
  );
  await openNamed('a');
  await openNamed('b');
  await pressBack();
  expect(screen.queryByText('Sheet b')).toBeNull();
  await pressBack();
  expect(screen.getByText('Sheet a')).toBeTruthy();
});
