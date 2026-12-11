import { MigrationInterface, QueryRunner } from "typeorm";

export class AddCompanyName1796960889878 implements MigrationInterface {
    name = 'AddCompanyName1796960889878'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`company\` varchar(100) NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`company\``);
    }

}
