// Generated once from the API table in README.md; edit freely, keep README.md in sync.
import type * as T from '@/types';
import { call, req } from './client';
import * as workspace from '../mock/workspace';

/** GET /teams/${teamId}/chat */
export function listChat(teamId: T.ID): Promise<T.ChatMessage[]> {
  return call(
    () => workspace.listChat(teamId),
    () => req<T.ChatMessage[]>('GET', `/teams/${teamId}/chat`),
  );
}

/** POST /teams/${teamId}/chat */
export function sendChat(teamId: T.ID, body: string): Promise<T.ChatMessage> {
  return call(
    () => workspace.sendChat(teamId, body),
    () => req<T.ChatMessage>('POST', `/teams/${teamId}/chat`, { body }),
  );
}

/** GET /teams/${teamId}/questions */
export function listQuestions(teamId: T.ID): Promise<T.Question[]> {
  return call(
    () => workspace.listQuestions(teamId),
    () => req<T.Question[]>('GET', `/teams/${teamId}/questions`),
  );
}

/** POST /teams/${teamId}/questions */
export function askQuestion(
  teamId: T.ID,
  input: { title: string; body: string },
): Promise<T.Question> {
  return call(
    () => workspace.askQuestion(teamId, input),
    () => req<T.Question>('POST', `/teams/${teamId}/questions`, input),
  );
}

/** POST /questions/${questionId}/answers */
export function answerQuestion(questionId: T.ID, body: string): Promise<T.Question> {
  return call(
    () => workspace.answerQuestion(questionId, body),
    () => req<T.Question>('POST', `/questions/${questionId}/answers`, { body }),
  );
}
