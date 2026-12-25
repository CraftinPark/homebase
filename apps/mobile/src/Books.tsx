import {
  BOOK_STATUS, OPEN_BOOK, STAR, bookLook, countRead, countReadThisYear, deleteBook, finishBook, rateBook, saveBook, shelves, today,
  type Book, type BookStatus,
} from '@homebase/core';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Pixels } from './Pixels';
import { store, useData } from './saved';
import { C, styles } from './styles';

function Button({ label, primary, onPress }: { label: string; primary?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={[styles.button, primary && styles.primary]}><Text style={styles.text}>{label}</Text></Pressable>;
}

function Cover({ book, onPress }: { book: Book; onPress: () => void }) {
  const { base, dark, light, ink, emblem } = bookLook(book);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={book.title} onPress={onPress}
      style={({ pressed }) => [local.cover, { backgroundColor: base, borderLeftColor: dark, borderTopColor: light, borderRightColor: dark, borderBottomColor: dark }, pressed && { transform: [{ translateY: -8 }] }]}>
      <Text numberOfLines={3} style={[styles.bold, { color: ink, textAlign: 'center' }]}>{book.title}</Text>
      <Pixels art={emblem} size={3} />
      <Text numberOfLines={1} style={[styles.text, { color: ink }]}>{book.author}</Text>
    </Pressable>
  );
}

function Spine({ book, onPress }: { book: Book; onPress: () => void }) {
  const { base, dark, light, ink, height, width, emblem } = bookLook(book);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={book.title} onPress={onPress}
      style={({ pressed }) => [local.spine, { height, width, backgroundColor: base, borderLeftColor: light, borderRightColor: dark }, pressed && { transform: [{ translateY: -8 }] }]}>
      {/* React Native has no vertical text, so the line is turned. */}
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text numberOfLines={1} style={[styles.bold, { color: ink, width: height - 44, transform: [{ rotate: '90deg' }] }]}>{book.title}</Text>
      </View>
      <Pixels art={emblem} size={2} />
    </Pressable>
  );
}

function Sheet({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable accessibilityLabel="Close" style={{ flex: 1, backgroundColor: 'rgba(8,6,14,.6)' }} onPress={onClose} />
        <View style={local.sheet}>{children}</View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function NewBook({ status, onClose }: { status: BookStatus; onClose: () => void }) {
  const [title, setTitle] = useState(''), [author, setAuthor] = useState('');
  const save = () => {
    if (!title.trim()) return;
    store.update(d => saveBook(d, { title, author, status, finished: today(), rating: 0 }));
    onClose();
  };
  return (
    <Sheet onClose={onClose}>
      <Text style={local.heading}>{BOOK_STATUS[status]}</Text>
      <TextInput style={styles.input} placeholder="Title" placeholderTextColor={C.muted} value={title} onChangeText={setTitle} autoFocus />
      <TextInput style={styles.input} placeholder="Author" placeholderTextColor={C.muted} value={author} onChangeText={setAuthor} onSubmitEditing={save} />
      <Button label="Put it on the shelf" primary onPress={save} />
    </Sheet>
  );
}

function OneBook({ book, onClose }: { book: Book; onClose: () => void }) {
  return (
    <Sheet onClose={onClose}>
      <Text style={local.heading}>{book.title}</Text>
      <Text style={styles.muted}>{[book.author, BOOK_STATUS[book.status], book.finished].filter(Boolean).join(' · ')}</Text>
      {book.status !== 'want' && (
        <View style={{ flexDirection: 'row' }}>
          {[1, 2, 3, 4, 5].map(n => (
            <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} stars`} style={{ padding: 8 }} onPress={() => {
              void Haptics.selectionAsync();
              store.update(d => rateBook(d, book.id, n === book.rating ? 0 : n));
            }}><Pixels art={STAR} size={3} color={n <= book.rating ? C.gold : '#57402f'} /></Pressable>
          ))}
        </View>
      )}
      {book.status !== 'read' && <Button label="I finished it" primary onPress={() => store.update(d => finishBook(d, book.id))} />}
      <Button label="Delete" onPress={() => { store.update(d => deleteBook(d, book.id)); onClose(); }} />
    </Sheet>
  );
}

export function Books() {
  const { books } = useData();
  const [openId, setOpenId] = useState<string | null>(null), [adding, setAdding] = useState<BookStatus | null>(null);
  const open = books.find(b => b.id === openId);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#20120d' }} contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
      <View style={local.title}>
        <Pixels art={OPEN_BOOK} size={3} />
        <View>
          <Text style={local.big}>BOOKS</Text>
          <Text style={[styles.muted, { color: '#c9b39c' }]}>{countRead(books)} read · {countReadThisYear(books)} in {today().slice(0, 4)}</Text>
        </View>
      </View>
      <View style={local.bookcase}>
        {shelves(books).map(({ status, books: shelved }) => (
          <View key={status}>
            <View style={local.shelf}>
              {shelved.map(book => (status === 'reading' ? <Cover key={book.id} book={book} onPress={() => setOpenId(book.id)} />
                : <Spine key={book.id} book={book} onPress={() => setOpenId(book.id)} />))}
              <Pressable accessibilityRole="button" accessibilityLabel={`Add a book to ${BOOK_STATUS[status]}`} style={local.slot} onPress={() => setAdding(status)}><Text style={local.plus}>+</Text></Pressable>
            </View>
            <View style={local.plank}><Text style={local.plate}>{BOOK_STATUS[status]}  {shelved.length}</Text></View>
          </View>
        ))}
      </View>
      {open && <OneBook book={open} onClose={() => setOpenId(null)} />}
      {adding && <NewBook status={adding} onClose={() => setAdding(null)} />}
    </ScrollView>
  );
}

const local = StyleSheet.create({
  title: { flexDirection: 'row', gap: 20, alignItems: 'center', justifyContent: 'center', paddingVertical: 20 },
  big: { fontFamily: 'Galmuri-Bold', fontSize: 36, lineHeight: 44, letterSpacing: 3, color: C.gold, textShadowColor: '#c4682d', textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 0 },
  bookcase: { borderWidth: 12, borderColor: '#6d4226', backgroundColor: '#38200f' },
  shelf: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 4, minHeight: 200, paddingHorizontal: 12, paddingTop: 24 },
  plank: { height: 18, backgroundColor: '#8a5430', borderTopWidth: 3, borderTopColor: '#b0713f', alignItems: 'flex-start' },
  plate: { fontFamily: 'Galmuri', fontSize: 12, lineHeight: 15, color: '#3b230c', backgroundColor: '#d9a441', paddingHorizontal: 8, marginLeft: 12 },
  cover: { width: 112, height: 152, padding: 8, borderLeftWidth: 8, borderTopWidth: 4, borderRightWidth: 4, borderBottomWidth: 4, alignItems: 'center', justifyContent: 'space-between', marginRight: 8 },
  spine: { borderLeftWidth: 4, borderRightWidth: 4, alignItems: 'center', paddingBottom: 10, overflow: 'hidden' },
  slot: { width: 44, height: 136, borderWidth: 2, borderStyle: 'dashed', borderColor: '#8a5430', alignItems: 'center', justifyContent: 'center' },
  plus: { fontFamily: 'Galmuri-Bold', fontSize: 24, color: '#c9b39c' },
  sheet: { backgroundColor: '#261812', borderTopWidth: 2, borderColor: '#57402f', padding: 20, paddingBottom: 40, gap: 12 },
  heading: { fontFamily: 'Galmuri-Bold', fontSize: 24, lineHeight: 30, color: C.text },
});
