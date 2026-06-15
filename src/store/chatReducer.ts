/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

interface ChatState {
  conversations: any[];
  messages: any[];
  currentConversation: any | null;
  currentMessages: any[];
  loading: boolean;
  error: any | null;
  directMessages: any[];
  stories: any[];
}

const initialState: ChatState = {
  conversations: [],
  messages: [],
  currentConversation: null,
  currentMessages: [],
  loading: false,
  error: null,
  directMessages: [],
  stories: [],
};

const chatReducer = (state = initialState, action: { type: string; payload?: any }): ChatState => {
  switch (action.type) {
    case 'FETCH_CONVERSATIONS_REQUEST':
      return { ...state, loading: true };

    case 'FETCH_CONVERSATIONS_SUCCESS':
      return {
        ...state,
        conversations: action.payload,
        loading: false,
        error: null,
      };

    case 'FETCH_CONVERSATIONS_FAILURE':
      return { ...state, loading: false, error: action.payload };

    case 'SET_CURRENT_CONVERSATION':
      return { ...state, currentConversation: action.payload };

    case 'FETCH_MESSAGES_SUCCESS':
      return { ...state, currentMessages: action.payload, error: null };

    case 'ADD_MESSAGE':
      return {
        ...state,
        currentMessages: [...state.currentMessages, action.payload],
        messages: [...state.messages, action.payload],
      };

    case 'FETCH_DIRECT_MESSAGES':
      return { ...state, directMessages: action.payload };

    case 'ADD_STORY':
      return { ...state, stories: [...state.stories, action.payload] };

    case 'FETCH_STORIES':
      return { ...state, stories: action.payload };

    default:
      return state;
  }
};

export default chatReducer;
