import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { shadows } from '@/constants/Theme';

interface DropdownProps {
  post: any;
  user: any;
  onShare: () => void;
  onMakePrivate: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export default function Dropdown({ post, user, onShare, onMakePrivate, onEdit, onDelete }: DropdownProps) {
  const isAdmin = user?.role === 'admin';
  const isAuthor = post.author === user?.fullName;

  return (
    <View style={[styles.popoverMenu, shadows.sm]}>
      <Pressable onPress={onShare} style={styles.popoverAction}>
        <Feather name="share" size={16} color="#475569" />
        <Text style={styles.popoverText}>Share</Text>
      </Pressable>

      {(isAdmin || isAuthor) && (
        <Pressable onPress={onMakePrivate} style={styles.popoverAction}>
          <Feather name="lock" size={16} color="#475569" />
          <Text style={styles.popoverText}>Make Private</Text>
        </Pressable>
      )}

      {(isAdmin || isAuthor) && (
        <>
          <Pressable onPress={onEdit} style={styles.popoverAction}>
            <Feather name="edit-2" size={16} color="#475569" />
            <Text style={styles.popoverText}>Edit</Text>
          </Pressable>
          
          <Pressable onPress={onDelete} style={[styles.popoverAction, { borderTopWidth: 1, borderColor: '#F1F5F9' }]}>
            <Feather name="trash-2" size={16} color="#EF4444" />
            <Text style={[styles.popoverText, { color: '#EF4444' }]}>Delete</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  popoverMenu: {
    position: 'absolute',
    top: 50,
    right: 18,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    width: 160,
    zIndex: 9999,
  },
  popoverAction: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 10,
  },
  popoverText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#475569',
  }
});
