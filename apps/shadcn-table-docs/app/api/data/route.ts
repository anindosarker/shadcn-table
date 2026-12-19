import { NextResponse } from 'next/server';
import { answerData } from '@/lib/example-api/data';

export async function GET(request: Request) {
  if (process.env.NODE_ENV === 'development') {
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  const answer = answerData(new URL(request.url));
  return NextResponse.json(answer.body, { status: answer.status });
}
