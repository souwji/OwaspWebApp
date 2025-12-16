import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Get Authorization header from request
    const authHeader = request.headers.get('Authorization');
    
    if (!authHeader) {
      return NextResponse.json(
        {
          msg: 'Authorization header is required',
          status: 401,
          user: null,
        },
        { status: 401 }
      );
    }

    // Proxy request to Flask backend
    const response = await fetch('https://admin.voorivex.ir/api/users', {
      method: 'GET',
      headers: {
        'Authorization': authHeader,
      },
    });

    const data = await response.json();

    // Return the response with the same status code
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    return NextResponse.json(
      {
        msg: 'Connection error. Please try again.',
        status: 500,
        user: null,
      },
      { status: 500 }
    );
  }
}

