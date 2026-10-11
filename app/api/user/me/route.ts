import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { NextResponse, NextRequest } from 'next/server';
import bcrypt from 'bcryptjs';
import { decrypt, encrypt } from '@/lib/encryption';
export async function GET() {
    const session = await auth();
    if (!session?.user.id) {
        return NextResponse.json({
            message: 'Unauthorized',
        }, { status: 401 });
    }
    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user) {
        return NextResponse.json({ message: 'Not Found' }, { status: 404 });
    }
    return NextResponse.json({
        firstName: user.firstName ? decrypt(user.firstName) : '',
        middleName: user.middleName ? decrypt(user.middleName) : '',
        lastName: user.lastName ? decrypt(user.lastName) : '',
        email: user.email,
        gender: user.gender ?? '',
        country: user.country ?? '',
        phoneCountryCode: user.phoneCountryCode ?? '',
        phone: user.phone ? decrypt(user.phone) : '',
        birthYear: user.birthYear ? decrypt(user.birthYear) : '',
        birthMonth: user.birthMonth ? decrypt(user.birthMonth) : '',
        birthDay: user.birthDay ? decrypt(user.birthDay) : '',
        hasPassword: !!user.password,
    });
}
// signup과 같은 규칙 (api/auth/signup 주석 참고)
const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
export async function PATCH(request: NextRequest) {
    const session = await auth();
    if (!session?.user.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    let body: Record<string, any>;
    try {
        body = await request.json();
    }
    catch {
        return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }
    const { firstName, middleName, lastName, gender, country, phoneCountryCode, phone, birthYear, birthMonth, birthDay, password, confirmPassword, currentPassword, } = body;
    const strFields: Record<string, unknown> = {
        firstName,
        lastName,
        country,
        phoneCountryCode,
        phone,
        birthYear,
        birthMonth,
        birthDay,
    };
    const data: Record<string, string> = {};
    const displayNameParts: string[] = [];
    for (const [field, val] of Object.entries(strFields)) {
        if (val === undefined)
            continue;
        if (typeof val !== 'string' ||
            val.trim().length === 0 ||
            val.length > 100) {
            return NextResponse.json({ error: `Invalid field: ${field}` }, { status: 400 });
        }
        if (['firstName', 'lastName', 'phone', 'birthYear', 'birthMonth', 'birthDay'].includes(field)) {
            if (field === 'firstName' || field === 'lastName')
                displayNameParts.push(val.trim());
            data[field] = encrypt(val.trim());
        }
        else {
            data[field] = val.trim();
        }
    }
    if (middleName !== undefined) {
        if (typeof middleName !== 'string' || middleName.length > 100) {
            return NextResponse.json({ error: 'Invalid field: middleName' }, { status: 400 });
        }
        data.middleName = middleName.trim() ? encrypt(middleName.trim()) : '';
    }
    if (gender !== undefined &&
        gender !== null &&
        gender !== '' &&
        (typeof gender !== 'string' || !['male', 'female', 'other'].includes(gender))) {
        return NextResponse.json({ error: 'Invalid gender value' }, { status: 400 });
    }
    if (gender !== undefined) {
        data.gender = gender || '';
    }
    if (password) {
        if (typeof password !== 'string' || !PASSWORD_RULE.test(password)) {
            return NextResponse.json({
                error: 'Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character',
            }, { status: 400 });
        }
        if (password !== confirmPassword) {
            return NextResponse.json({ error: 'Passwords do not match' }, { status: 400 });
        }
        // 세션만 탈취해서 비밀번호를 바꿔 계정을 뺏지 못하게, 비밀번호가 있는 계정은 현재 비밀번호를 꼭 확인
        // 구글로만 가입해서 비밀번호가 없는 계정은 여기서 처음 설정하는 거라 확인할 게 없음
        const existing = await prisma.user.findUnique({
            where: { id: session.user.id },
            select: { password: true },
        });
        if (existing?.password) {
            if (typeof currentPassword !== 'string' || !currentPassword) {
                return NextResponse.json({ error: 'Current password is required' }, { status: 400 });
            }
            const isValid = await bcrypt.compare(currentPassword, existing.password);
            if (!isValid) {
                return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 });
            }
        }
        data.password = await bcrypt.hash(password, 12);
    }
    if (displayNameParts.length > 0) {
        data.name = displayNameParts.join(' ');
    }
    await prisma.user.update({
        where: { id: session.user.id },
        data,
    });
    return NextResponse.json({
        ok: true,
    });
}
// 회원탈퇴 Account/Session 등은 cascade로 같이 지워지고, 작성한 리뷰와 댓글은 남기고 작성자 연결만 끊김 (onDelete: SetNull)
export async function DELETE(request: NextRequest) {
    const session = await auth();
    if (!session?.user.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { password: true },
    });
    if (!user) {
        return NextResponse.json({ error: 'Not Found' }, { status: 404 });
    }
    if (user.password) {
        const body = await request.json().catch(() => ({}));
        const password = body.password;
        if (typeof password !== 'string' || !password) {
            return NextResponse.json({ error: 'Password is required' }, { status: 400 });
        }
        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
            return NextResponse.json({ error: 'Password is incorrect' }, { status: 400 });
        }
    }
    await prisma.user.delete({ where: { id: session.user.id } });
    return NextResponse.json({ ok: true });
}
