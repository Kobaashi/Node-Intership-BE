import { HttpStatus } from '@nestjs/common';
import { IsNumber, IsObject, IsString } from 'class-validator';
import { DetailGetDto } from './detail.dto';

export class ResponseGetDto {
  @IsNumber()
  status_code: HttpStatus;

  @IsObject()
  detail: DetailGetDto;

  @IsString()
  result: string;
}
