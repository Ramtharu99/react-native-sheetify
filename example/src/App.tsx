import { useRef, useState } from 'react';
import type { ReactNode, Ref } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {
  sheetManager,
  SheetFlatList,
  SheetHeaderButton,
  SheetScrollView,
  SheetSectionList,
  BottomSheet,
  useBottomSheet,
} from 'react-native-sheetify';
import type { BottomSheetRef } from 'react-native-sheetify';

const CITIES = [
  ['Kathmandu', 'Nepal'],
  ['Pokhara', 'Nepal'],
  ['Lisbon', 'Portugal'],
  ['Kyoto', 'Japan'],
  ['Oslo', 'Norway'],
  ['Nairobi', 'Kenya'],
  ['Lima', 'Peru'],
  ['Toronto', 'Canada'],
  ['Hanoi', 'Vietnam'],
  ['Vienna', 'Austria'],
  ['Accra', 'Ghana'],
  ['Wellington', 'New Zealand'],
  ['Seville', 'Spain'],
  ['Tbilisi', 'Georgia'],
  ['Montevideo', 'Uruguay'],
  ['Helsinki', 'Finland'],
  ['Chiang Mai', 'Thailand'],
  ['Marrakesh', 'Morocco'],
  ['Ljubljana', 'Slovenia'],
  ['Cusco', 'Peru'],
].map(([name = '', country = '']) => ({ name, country }));

const SECTIONS = [
  { title: 'Fruit', data: ['Apples', 'Bananas', 'Mangoes', 'Pears', 'Plums'] },
  { title: 'Grains', data: ['Barley', 'Millet', 'Oats', 'Rice', 'Wheat'] },
  { title: 'Spices', data: ['Cumin', 'Ginger', 'Pepper', 'Turmeric'] },
  { title: 'Vegetables', data: ['Beans', 'Carrots', 'Kale', 'Okra', 'Peas'] },
];

const REVERSED_SECTIONS = SECTIONS.map(({ title, data }) => ({
  title,
  data: [...data].reverse(),
})).reverse();

const FIELDS = [
  'Full name',
  'Email',
  'Phone',
  'Street',
  'City',
  'Postal code',
  'Country',
  'Company',
  'Notes',
];

const COLORS = ['#5B5BD6', '#E5484D', '#30A46C', '#F76B15', '#0090FF'];

type DemoProps = { ref: Ref<BottomSheetRef> };

function Button({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  );
}

function Row({ title, detail }: { title: string; detail?: string }) {
  const color = COLORS[title.length % COLORS.length];
  return (
    <View style={styles.row}>
      <View style={[styles.avatar, { backgroundColor: color }]}>
        <Text style={styles.buttonText}>{title[0]}</Text>
      </View>
      <View>
        <Text style={styles.rowTitle}>{title}</Text>
        {detail && <Text style={styles.detail}>{detail}</Text>}
      </View>
    </View>
  );
}

function SnapPointsSheet({ ref }: DemoProps) {
  return (
    <BottomSheet
      ref={ref}
      testID="snap-points"
      snapPoints={['30%', '55%', '90%']}
      header={{
        title: 'Snap points',
        subtitle: 'Drag, flick or use the buttons',
        showCloseButton: true,
      }}
      onOpen={() => console.log('onOpen')}
      onClose={() => console.log('onClose')}
      onChange={(index) => console.log('onChange', index)}
      onAnimate={(from, to) => console.log('onAnimate', from, to)}
      onDismiss={(reason) => console.log('onDismiss', reason)}
      onHapticFeedback={() => console.log('onHapticFeedback')}
    >
      <SnapPointsContent />
    </BottomSheet>
  );
}

function SnapPointsContent() {
  const { expand, collapse, snapToPosition, close } = useBottomSheet();
  return (
    <View style={styles.content}>
      <Button title="Expand" onPress={expand} />
      <Button title="Collapse" onPress={collapse} />
      <Button title="Go to 75%" onPress={() => snapToPosition('75%')} />
      <Button title="Close" onPress={close} />
    </View>
  );
}

function DynamicSheet({ ref }: DemoProps) {
  const [count, setCount] = useState(2);
  return (
    <BottomSheet
      ref={ref}
      testID="dynamic"
      header={{
        title: 'Travellers',
        subtitle: 'The sheet follows its content',
      }}
    >
      <View>
        {CITIES.slice(0, count).map((city) => (
          <Row key={city.name} title={city.name} detail={city.country} />
        ))}
        <View style={styles.actions}>
          <View style={styles.flex}>
            <Button
              title="Remove"
              onPress={() => setCount((n) => Math.max(1, n - 1))}
            />
          </View>
          <View style={styles.flex}>
            <Button title="Add" onPress={() => setCount((n) => n + 1)} />
          </View>
        </View>
      </View>
    </BottomSheet>
  );
}

function ListSheet({ ref }: DemoProps) {
  const [query, setQuery] = useState('');
  return (
    <BottomSheet
      ref={ref}
      testID="list"
      snapPoints={['50%', '90%']}
      headerComponent={({ onClosePress }) => (
        <View style={styles.search}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search cities"
            placeholderTextColor="#8E8E93"
            style={[styles.input, styles.flex]}
          />
          <Text style={styles.link} onPress={onClosePress}>
            Done
          </Text>
        </View>
      )}
    >
      <SheetFlatList
        data={CITIES.filter(({ name }) =>
          name.toLowerCase().includes(query.toLowerCase())
        )}
        keyExtractor={(city) => city.name}
        renderItem={({ item }) => (
          <Row title={item.name} detail={item.country} />
        )}
      />
    </BottomSheet>
  );
}

function SectionSheet({ ref }: DemoProps) {
  const [isReversed, setIsReversed] = useState(false);
  return (
    <BottomSheet
      ref={ref}
      testID="sections"
      snapPoints={['100%']}
      header={{
        title: 'Groceries',
        align: 'center',
        leftComponent: (
          <SheetHeaderButton onPress={() => setIsReversed((value) => !value)}>
            {isReversed ? 'Z–A' : 'A–Z'}
          </SheetHeaderButton>
        ),
        showCloseButton: true,
      }}
    >
      <SheetSectionList
        sections={isReversed ? REVERSED_SECTIONS : SECTIONS}
        keyExtractor={(item) => item}
        renderItem={({ item }) => <Row title={item} />}
        renderSectionHeader={({ section }) => (
          <Text style={styles.section}>{section.title}</Text>
        )}
      />
    </BottomSheet>
  );
}

function FormSheet({ ref }: DemoProps) {
  return (
    <BottomSheet
      ref={ref}
      testID="form"
      snapPoints={['60%']}
      header={{ title: 'Your details', showCloseButton: true }}
    >
      <SheetScrollView contentContainerStyle={styles.content}>
        {FIELDS.map((field) => (
          <TextInput
            key={field}
            placeholder={field}
            placeholderTextColor="#8E8E93"
            style={styles.input}
          />
        ))}
      </SheetScrollView>
    </BottomSheet>
  );
}

function StretchingHandle() {
  const { animatedIndex } = useBottomSheet();
  const style = useAnimatedStyle(() => ({
    width: 40 + Math.max(0, animatedIndex.value) * 60,
  }));
  return <Animated.View style={[styles.stretchingHandle, style]} />;
}

function FloatingSheet({ ref }: DemoProps) {
  return (
    <BottomSheet
      ref={ref}
      testID="floating"
      snapPoints={[230, 400]}
      bottomOffset={40}
      backdrop={{ color: '#1B1464', opacity: 0.6 }}
      closeOnBackdropSwipe
      handleComponent={<StretchingHandle />}
      containerStyle={styles.floating}
      header={{
        title: 'Custom everything',
        subtitle: 'Container, handle, header and backdrop',
        align: 'center',
        titleStyle: styles.light,
        subtitleStyle: styles.lightDetail,
      }}
    >
      <View style={styles.content}>
        <Button title="Looks good" onPress={sheetManager.closeTop} />
      </View>
    </BottomSheet>
  );
}

function NestedSheet({ ref }: DemoProps) {
  return (
    <BottomSheet
      ref={ref}
      testID="nested"
      snapPoints={['60%']}
      header={{ title: 'First sheet', showCloseButton: true }}
    >
      <View style={styles.content}>
        <Button
          title="Open another one"
          onPress={() => sheetManager.open('second')}
        />
        <Button
          title="Open one from the screen"
          onPress={() => sheetManager.open('sibling')}
        />
        <BottomSheet name="second" header={{ title: 'Second sheet' }}>
          <View style={styles.content}>
            <Button title="Close all" onPress={sheetManager.closeAll} />
          </View>
        </BottomSheet>
      </View>
    </BottomSheet>
  );
}

const DEMOS = [
  ['Snap points', 'Three heights, default header', SnapPointsSheet],
  ['Dynamic height', 'Follows its content', DynamicSheet],
  ['List and search', 'FlatList with a custom header', ListSheet],
  ['Full screen', 'SectionList with a centered title', SectionSheet],
  ['Form', 'Inputs in a scroll view', FormSheet],
  ['Floating', 'Custom container, handle and backdrop', FloatingSheet],
  ['Nested', 'Sheets on top of each other', NestedSheet],
] as const;

function Card({
  title,
  detail,
  onPress,
  children,
}: {
  title: string;
  detail: string;
  onPress: () => void;
  children?: ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.flex}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      {children ?? <Text style={styles.chevron}>›</Text>}
    </Pressable>
  );
}

function Demos() {
  const insets = useSafeAreaInsets();
  const refs = useRef<Record<string, BottomSheetRef | null>>({});
  const [persistent, setPersistent] = useState(false);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Sheetify</Text>
        {DEMOS.map(([title, detail]) => (
          <Card
            key={title}
            title={title}
            detail={detail}
            onPress={() => refs.current[title]?.open()}
          />
        ))}
        <Card
          title="Persistent"
          detail="The screen stays usable"
          onPress={() => setPersistent((value) => !value)}
        >
          <Text style={styles.link}>{persistent ? 'Hide' : 'Show'}</Text>
        </Card>
      </ScrollView>

      {DEMOS.map(([title, , Demo]) => (
        <Demo
          key={title}
          ref={(value) => {
            refs.current[title] = value;
          }}
        />
      ))}
      <BottomSheet name="sibling" header={{ title: 'From the screen' }}>
        <View style={styles.content}>
          <Button
            title="Close the first sheet"
            onPress={() => refs.current.Nested?.close()}
          />
          <Button title="Close this sheet" onPress={sheetManager.closeTop} />
        </View>
      </BottomSheet>
      <BottomSheet
        modal={false}
        visible={persistent}
        testID="persistent"
        snapPoints={[110, '50%']}
        header={{ title: 'Now playing', subtitle: 'Drag up for more' }}
      >
        <Row title="Morning walk" detail="3:42" />
        <Row title="Slow train" detail="4:10" />
      </BottomSheet>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Demos />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F2F2F7' },
  flex: { flex: 1 },
  content: { padding: 16, gap: 12 },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: '#1C1C1E',
    marginVertical: 8,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  chevron: { fontSize: 24, color: '#C7C7CC' },
  button: {
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#5B5BD6',
  },
  pressed: { opacity: 0.6 },
  buttonText: { color: '#FFFFFF', fontWeight: '600' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { fontSize: 16, fontWeight: '600', color: '#1C1C1E' },
  detail: { fontSize: 14, color: '#6C6C70', marginTop: 2 },
  actions: { flexDirection: 'row', gap: 12, padding: 16 },
  section: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    fontWeight: '700',
    color: '#6C6C70',
    backgroundColor: '#F2F2F7',
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  input: {
    padding: 12,
    borderRadius: 10,
    color: '#1C1C1E',
    backgroundColor: '#EEEEF0',
  },
  link: { color: '#5B5BD6', fontWeight: '600' },
  floating: {
    marginHorizontal: 16,
    backgroundColor: '#23224A',
    borderRadius: 28,
  },
  light: { color: '#FFFFFF' },
  lightDetail: { color: '#B5B3E0' },
  stretchingHandle: {
    height: 4,
    margin: 12,
    borderRadius: 2,
    alignSelf: 'center',
    backgroundColor: '#A29BFE',
  },
});
