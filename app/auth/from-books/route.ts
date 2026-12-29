import { NextResponse } from "next/server";
import { BOOKS_URL } from "@/lib/auth/books";

export const dynamic = "force-dynamic";
export const GET = () => NextResponse.redirect(`${BOOKS_URL}/to-quran`);
