import { NextResponse } from 'next/server';
import { answerMoreData } from '@/lib/example-api/moredata';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ phoneNumber: string }> },
) {
  if (process.env.NODE_ENV === 'development') {
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  const { phoneNumber } = await params;
  const answer = answerMoreData(phoneNumber);
  return NextResponse.json(answer.body, { status: answer.status });
}
