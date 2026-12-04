import React from 'react';
import CompanionDropdown, { DropdownOption } from '@/components/ui/CompanionDropdown';
import { Post } from '@/features/posts/PostManager';
import { sharePost, formatPrice } from '@/utils/posts';
import { canManagePosts } from '@/utils/roles';

interface PostDropdownProps {
  post: Post;
  user: any;
  isBookmarked?: boolean;
  onToggleBookmark?: () => void;
  onShare?: () => void;
  onTogglePrivacy?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  trigger?: (open: () => void, isOpen: boolean) => React.ReactNode;
  triggerIconColor?: string;
}

export default function Dropdown({
  post,
  user,
  isBookmarked = false,
  onToggleBookmark,
  onShare,
  onTogglePrivacy,
  onEdit,
  onDelete,
  trigger,
  triggerIconColor,
}: PostDropdownProps) {
  const hasPostPerms = canManagePosts(user);
  const isAuthor = Boolean(
    user && ((post.authorId && post.authorId === user.id) || post.author === user.fullName)
  );
  const canManage = hasPostPerms || isAuthor;
  const isPrivate = post.status === 'private';

  const options: DropdownOption[] = [];

  if (onToggleBookmark) {
    options.push({
      id: 'bookmark',
      label: isBookmarked ? 'Saved to Library' : 'Save for Later',
      subtitle: isBookmarked ? 'Remove from reading list' : 'Bookmark this post',
      icon: 'bookmark',
      active: isBookmarked,
      onPress: onToggleBookmark,
    });
  }

  options.push({
    id: 'share',
    label: 'Share Post',
    subtitle: 'Send link to friends',
    icon: 'share-2',
    onPress: () => {
      if (onShare) onShare();
      else sharePost(post);
    },
  });

  if (canManage && onTogglePrivacy) {
    options.push({
      id: 'privacy',
      label: isPrivate ? 'Make Public' : 'Make Private',
      subtitle: isPrivate ? 'Visible to everyone' : 'Hide from public feed',
      icon: isPrivate ? 'globe' : 'lock',
      dividerBefore: true,
      onPress: onTogglePrivacy,
    });
  }

  if (canManage && onEdit) {
    options.push({
      id: 'edit',
      label: 'Edit Post',
      subtitle: 'Update content or price',
      icon: 'edit-2',
      dividerBefore: !onTogglePrivacy,
      onPress: onEdit,
    });
  }

  if (canManage && onDelete) {
    options.push({
      id: 'delete',
      label: 'Delete Post',
      subtitle: 'Permanently remove',
      icon: 'trash-2',
      destructive: true,
      dividerBefore: true,
      onPress: onDelete,
    });
  }

  const headerSubtitle = [
    post.category || 'Editorial',
    post.price && post.price > 0 ? formatPrice(post.price) : 'Free',
  ].join(' · ');

  return (
    <CompanionDropdown
      options={options}
      headerTitle={post.author}
      headerSubtitle={headerSubtitle}
      trigger={trigger}
      triggerIconColor={triggerIconColor}
    />
  );
}
