import { answerData } from './data';
import { answerMoreData } from './moredata';
import { answerTreeData } from './treedata';
import { answerUsers } from './users';

/** An answer with no type of Next.js or of the Worker in it. */
export interface ExampleApiAnswer {
  readonly status: number;
  readonly body: unknown;
}

const MORE_DATA_PATH = '/api/moredata/';

/** The answer for a GET of one of the four addresses; undefined for every other request. */
export function answerExampleApi(
  method: string,
  url: URL,
): ExampleApiAnswer | undefined {
  if (method !== 'GET') return undefined;
  switch (url.pathname) {
    case '/api/data':
      return answerData(url);
    case '/api/treedata':
      return answerTreeData(url);
    case '/api/users':
      return answerUsers(url);
  }
  const segment = url.pathname.startsWith(MORE_DATA_PATH)
    ? url.pathname.slice(MORE_DATA_PATH.length)
    : '';
  if (!segment || segment.includes('/')) return undefined;
  let phoneNumber: string;
  try {
    phoneNumber = decodeURIComponent(segment);
  } catch {
    return undefined;
  }
  return answerMoreData(phoneNumber);
}
