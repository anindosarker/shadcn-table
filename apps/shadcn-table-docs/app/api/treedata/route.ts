import { NextResponse } from 'next/server';
import { answerTreeData } from '@/lib/example-api/treedata';

export async function GET(request: Request) {
  if (process.env.NODE_ENV === 'development') {
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  const answer = answerTreeData(new URL(request.url));
  return NextResponse.json(answer.body, { status: answer.status });
}
