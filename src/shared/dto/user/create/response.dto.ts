import { HttpStatus } from '@nestjs/common';
import { IsNumber, IsObject, IsString } from 'class-validator';
import { DetailDto } from '../detail/detail.dto';

export class ResponseCreateDto {
  @IsNumber()
  status_code: HttpStatus;

  @IsObject()
  detail: DetailDto;

  @IsString()
  result: string;
}
