/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

interface EventState {
  events: any[];
  currentEvent: any | null;
  loading: boolean;
  error: any | null;
  attendanceRecords: any[];
}

const initialState: EventState = {
  events: [],
  currentEvent: null,
  loading: false,
  error: null,
  attendanceRecords: [],
};

const eventReducer = (state = initialState, action: { type: string; payload?: any }): EventState => {
  switch (action.type) {
    case 'FETCH_EVENTS_REQUEST':
      return { ...state, loading: true, error: null };

    case 'FETCH_EVENTS_SUCCESS':
      return { ...state, events: action.payload, loading: false, error: null };

    case 'FETCH_EVENTS_FAILURE':
      return { ...state, loading: false, error: action.payload };

    case 'SET_CURRENT_EVENT':
      return { ...state, currentEvent: action.payload };

    case 'CREATE_EVENT':
      return { ...state, events: [...state.events, action.payload] };

    case 'UPDATE_EVENT':
      return {
        ...state,
        events: state.events.map((event) =>
          event.id === action.payload.id ? action.payload : event
        ),
      };

    case 'DELETE_EVENT':
      return {
        ...state,
        events: state.events.filter((event) => event.id !== action.payload),
      };

    case 'ADD_ATTENDANCE_RECORD':
      return {
        ...state,
        attendanceRecords: [...state.attendanceRecords, action.payload],
      };

    case 'FETCH_ATTENDANCE_RECORDS':
      return { ...state, attendanceRecords: action.payload };

    default:
      return state;
  }
};

export default eventReducer;
