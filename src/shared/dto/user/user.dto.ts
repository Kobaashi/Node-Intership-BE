export class UserDto {
  id: string;
  firstName: string;
  secondName: string;
  email: string;
  password: string;
  createdAt: Date;
  updateAt: Date | null;
  deletedAt: Date | null;
}
