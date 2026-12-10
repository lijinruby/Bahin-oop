import AsyncStorage from '@react-native-async-storage/async-storage';
import { House } from '../models/House';

/** Anything that can keep a house between visits. */
export interface IStorage {
  load(): Promise<House | null>;
  save(house: House): Promise<void>;
  clear(): Promise<void>;
}

/** Keeps the house on the phone itself, as one JSON record. Nothing leaves the device. */
export class PhoneStorage implements IStorage {
  static readonly key = 'bahin.house.v1';

  async load(): Promise<House | null> {
    const text = await AsyncStorage.getItem(PhoneStorage.key);
    if (!text) return null;
    return House.fromJSON(JSON.parse(text)); // the model classes validate the data as they rebuild it
  }

  async save(house: House): Promise<void> {
    await AsyncStorage.setItem(PhoneStorage.key, JSON.stringify(house.toJSON()));
  }

  async clear(): Promise<void> {
    await AsyncStorage.removeItem(PhoneStorage.key);
  }
}

/** Keeps the house in memory only. Used by the tests, so they never touch a phone's storage. */
export class MemoryStorage implements IStorage {
  #saved: string | null = null;

  async load(): Promise<House | null> { return this.#saved ? House.fromJSON(JSON.parse(this.#saved)) : null; }
  async save(house: House): Promise<void> { this.#saved = JSON.stringify(house.toJSON()); }
  async clear(): Promise<void> { this.#saved = null; }
}
