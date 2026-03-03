import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { CompanyUser } from 'src/db/entity/company_user.entity';
import { CompanyInvitation } from 'src/db/entity/invitation.entity';
import { User } from 'src/db/entity/user.entity';
import { Role } from 'src/shared/enum/role.enum';
import { Status } from 'src/shared/enum/status.enum';

export class InvitationDto {
  id: string;
  status: Status;
  message?: string;
}

export class ActionResponseDto {
  @IsEmail()
  @IsString()
  @IsNotEmpty()
  userEmail: string;

  @IsString()
  @IsNotEmpty()
  companyName: string;

  status: Status;

  @IsOptional()
  invitation?: InvitationDto;

  @IsOptional()
  newMember?: User;

  @IsOptional()
  newMemberEmail?: string;

  @IsOptional()
  newMemberRole?: Role;
}
