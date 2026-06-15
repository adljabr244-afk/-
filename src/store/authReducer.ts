/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

interface AuthState {
  isLoggedIn: boolean;
  user: any | null;
  loading: boolean;
  error: any | null;
  token: any | null;
  userRole: any | null;
}

const initialState: AuthState = {
  isLoggedIn: false,
  user: null,
  loading: false,
  error: null,
  token: null,
  userRole: null,
};

const authReducer = (state = initialState, action: { type: string; payload?: any }): AuthState => {
  switch (action.type) {
    case 'AUTH_LOGIN_REQUEST':
      return { ...state, loading: true, error: null };

    case 'AUTH_LOGIN_SUCCESS':
      return {
        ...state,
        isLoggedIn: true,
        user: action.payload.user,
        token: action.payload.token,
        userRole: action.payload.role,
        loading: false,
        error: null,
      };

    case 'AUTH_LOGIN_FAILURE':
      return { ...state, loading: false, error: action.payload };

    case 'AUTH_REGISTER_REQUEST':
      return { ...state, loading: true, error: null };

    case 'AUTH_REGISTER_SUCCESS':
      return { ...state, loading: false, error: null };

    case 'AUTH_REGISTER_FAILURE':
      return { ...state, loading: false, error: action.payload };

    case 'AUTH_LOGOUT':
      return initialState;

    case 'AUTH_UPDATE_PROFILE':
      return {
        ...state,
        user: { ...state.user, ...action.payload },
      };

    default:
      return state;
  }
};

export default authReducer;
