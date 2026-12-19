import crypto from 'node:crypto';

export interface SessionUser {
  id: string;
  phone: string;
  name: string;
  employeeNo: string;
  department: string;
  isAdmin: boolean;
}

const SESSION_SECRET =
  process.env.SESSION_SECRET || 'mfg-handbook-dev-secret-please-change-in-prod';

const AUTH_MODE = (process.env.AUTH_MODE || 'demo').toLowerCase();

function getAdminPhones(): Set<string> {
  const raw = process.env.ADMIN_PHONES || '13800138000,13900139000';
  return new Set(
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
}

/**
 * 演示模式下的内置员工数据（AUTH_MODE=demo 时生效）
 * 正式上线后将 AUTH_MODE 切换为 external，直接调用你们已有的员工 User 短信验证码接口。
 */
const DEMO_USERS: Record<string, Omit<SessionUser, 'isAdmin'>> = {
  '13800138000': {
    id: 'u-admin-01',
    phone: '13800138000',
    name: '陈敏',
    employeeNo: 'ZW-0008',
    department: '综合管理部（HR）',
  },
  '13612345678': {
    id: 'u-worker-01',
    phone: '13612345678',
    name: '张伟',
    employeeNo: 'ZW-1042',
    department: '总装二车间 · B 班',
  },
};

export function getAuthMode() {
  return AUTH_MODE;
}

export async function sendLoginOtp(phone: string): Promise<{ ok: boolean; message: string; demoOtp?: string }> {
  const cleanPhone = phone.trim();
  if (!cleanPhone || cleanPhone.length < 4) {
    return { ok: false, message: '请输入有效的员工手机号或工号' };
  }

  if (AUTH_MODE === 'external') {
    const url = process.env.EXTERNAL_AUTH_SEND_OTP_URL;
    if (!url) {
      return { ok: false, message: '服务端未配置 EXTERNAL_AUTH_SEND_OTP_URL' };
    }
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.EXTERNAL_AUTH_API_KEY
          ? { Authorization: `Bearer ${process.env.EXTERNAL_AUTH_API_KEY}` }
          : {}),
      },
      body: JSON.stringify({ phone: cleanPhone }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return { ok: false, message: errText || '发送验证码失败，请确认手机号已在员工库中' };
    }
    return { ok: true, message: '短信验证码已发送，请注意查收' };
  }

  // Demo mode: instant mock OTP
  return {
    ok: true,
    message: '演示模式已模拟发送验证码（验证码固定为 123456）',
    demoOtp: '123456',
  };
}

export async function verifyLoginOtp(
  phone: string,
  code: string
): Promise<{ ok: boolean; user?: SessionUser; message?: string }> {
  const cleanPhone = phone.trim();
  const cleanCode = code.trim();
  const adminPhones = getAdminPhones();

  if (AUTH_MODE === 'external') {
    const url = process.env.EXTERNAL_AUTH_VERIFY_URL;
    if (!url) {
      return { ok: false, message: '服务端未配置 EXTERNAL_AUTH_VERIFY_URL' };
    }
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.EXTERNAL_AUTH_API_KEY
          ? { Authorization: `Bearer ${process.env.EXTERNAL_AUTH_API_KEY}` }
          : {}),
      },
      body: JSON.stringify({ phone: cleanPhone, code: cleanCode }),
    });
    if (!res.ok) {
      return { ok: false, message: '验证码错误或该手机号非在职员工' };
    }
    const payload = (await res.json()) as {
      id?: string;
      phone?: string;
      name?: string;
      employeeNo?: string;
      department?: string;
      isAdmin?: boolean;
    };
    const resolvedPhone = payload.phone || cleanPhone;
    return {
      ok: true,
      user: {
        id: payload.id || `ext-${resolvedPhone}`,
        phone: resolvedPhone,
        name: payload.name || '在职员工',
        employeeNo: payload.employeeNo || 'EMP',
        department: payload.department || '制造中心',
        isAdmin: Boolean(payload.isAdmin) || adminPhones.has(resolvedPhone),
      },
    };
  }

  // Demo mode verification
  if (cleanCode !== '123456') {
    return { ok: false, message: '演示模式验证码为 123456，请重新输入' };
  }

  const preset = DEMO_USERS[cleanPhone];
  const user: SessionUser = preset
    ? { ...preset, isAdmin: adminPhones.has(preset.phone) }
    : {
        id: `demo-${cleanPhone}`,
        phone: cleanPhone,
        name: `同事 ${cleanPhone.slice(-4)}`,
        employeeNo: `ZW-${cleanPhone.slice(-4)}`,
        department: '生产制造部',
        isAdmin: adminPhones.has(cleanPhone),
      };

  return { ok: true, user };
}

export function signSessionToken(user: SessionUser): string {
  const payload = Buffer.from(
    JSON.stringify({ ...user, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token?: string | null): SessionUser | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as SessionUser & {
      exp: number;
    };
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return {
      id: parsed.id,
      phone: parsed.phone,
      name: parsed.name,
      employeeNo: parsed.employeeNo,
      department: parsed.department,
      isAdmin: parsed.isAdmin,
    };
  } catch {
    return null;
  }
}
