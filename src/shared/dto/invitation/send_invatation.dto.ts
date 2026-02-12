import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SendInvitationDto {
  @IsEmail()
  @IsString()
  @IsNotEmpty()
  userEmail: string;

  @IsString()
  @IsNotEmpty()
  companyName: string;
}
