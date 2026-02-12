import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { InvatationStatus } from 'src/shared/enum/invitation.enum';

export class InvitationResponseDto {
  @IsEmail()
  @IsString()
  @IsNotEmpty()
  userEmail: string;

  @IsString()
  @IsNotEmpty()
  companyName: string;

  status: InvatationStatus;
}
