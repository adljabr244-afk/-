/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

interface UserState {
  users: any[];
  currentUser: any | null;
  loading: boolean;
  error: any | null;
  filteredUsers: any[];
}

const initialState: UserState = {
  users: [],
  currentUser: null,
  loading: false,
  error: null,
  filteredUsers: [],
};

const userReducer = (state = initialState, action: { type: string; payload?: any }): UserState => {
  switch (action.type) {
    case 'FETCH_USERS_REQUEST':
      return { ...state, loading: true, error: null };

    case 'FETCH_USERS_SUCCESS':
      return { ...state, users: action.payload, loading: false, error: null };

    case 'FETCH_USERS_FAILURE':
      return { ...state, loading: false, error: action.payload };

    case 'SET_CURRENT_USER':
      return { ...state, currentUser: action.payload };

    case 'ADD_USER':
      return { ...state, users: [...state.users, action.payload] };

    case 'UPDATE_USER':
      return {
        ...state,
        users: state.users.map((user) =>
          user.id === action.payload.id ? action.payload : user
        ),
      };

    case 'DELETE_USER':
      return {
        ...state,
        users: state.users.filter((user) => user.id !== action.payload),
      };

    case 'FILTER_USERS':
      return { ...state, filteredUsers: action.payload };

    default:
      return state;
  }
};

export default userReducer;
