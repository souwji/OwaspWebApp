import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: { user_id: string } }
) {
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

    const userId = params.user_id;

    // Proxy request to Flask backend
    const response = await fetch(`https://admin.voorivex.ir/user/${userId}`, {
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

export async function PATCH(
  request: NextRequest,
  { params }: { params: { user_id: string } }
) {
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

    const userId = params.user_id;
    const body = await request.json();

    // Proxy request to Flask backend
    const response = await fetch(`https://admin.voorivex.ir/user/${userId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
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

export async function DELETE(
  request: NextRequest,
  { params }: { params: { user_id: string } }
) {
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

    const userId = params.user_id;

    // Proxy request to Flask backend
    const response = await fetch(`https://admin.voorivex.ir/user/${userId}`, {
      method: 'DELETE',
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

