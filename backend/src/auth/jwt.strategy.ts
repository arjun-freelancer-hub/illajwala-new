import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthUser } from '../common/decorators/current-user.decorator';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'illajwala-super-secret-dev-key-change-in-prod',
    });
  }

  async validate(payload: AuthUser): Promise<AuthUser> {
    return {
      userId: payload.userId,
      phone: payload.phone,
      name: payload.name,
      role: payload.role,
      clinicId: payload.clinicId ?? null,
      doctorId: payload.doctorId ?? null,
    };
  }
}
