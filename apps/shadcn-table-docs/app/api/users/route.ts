import { NextResponse } from 'next/server';
import { answerUsers } from '@/lib/example-api/users';

export async function GET(request: Request) {
  if (process.env.NODE_ENV === 'development') {
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  const answer = answerUsers(new URL(request.url));
  return NextResponse.json(answer.body, { status: answer.status });
}
