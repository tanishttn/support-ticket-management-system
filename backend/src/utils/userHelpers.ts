import User from "../models/User";
import { fieldError } from "../types/apiErrors";
import { assertValidObjectId, ServiceError } from "./serviceError";

export const assertUserExists = async (
  userId: string,
  fieldName = "user",
) => {
  assertValidObjectId(userId, fieldName);

  const user = await User.findById(userId).select("_id");

  if (!user) {
    throw new ServiceError(`${fieldName} not found`, 404, [
      fieldError(fieldName, `No user found for ${fieldName}`),
    ]);
  }

  return user;
};
