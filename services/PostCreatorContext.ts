import React, { createContext, useContext } from 'react';

interface PostCreatorContextType {
  openPostCreator: () => void;
}

const PostCreatorContext = createContext<PostCreatorContextType>({
  openPostCreator: () => {},
});

export const usePostCreator = () => useContext(PostCreatorContext);
export const PostCreatorProvider = PostCreatorContext.Provider;
