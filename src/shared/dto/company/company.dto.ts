import { IsString, MinLength } from 'class-validator';

export class CompanyDto {
  @IsString()
  name: string;

  @IsString()
  description: string;
}
