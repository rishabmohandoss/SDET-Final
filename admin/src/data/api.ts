// Screens import `api` from here and never call Parse directly. Mode: mock, live or hybrid (default).
import { makeApi } from './hybrid';

export const api = makeApi();
export { resetMock } from './mock/mockApi';
