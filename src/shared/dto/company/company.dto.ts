import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export class CompanyDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsOptional()
  @IsIn(['hidden', 'visible'])
  visible?: 'hidden' | 'visible';

  @IsString()
  @IsOptional()
  description?: string;
}
