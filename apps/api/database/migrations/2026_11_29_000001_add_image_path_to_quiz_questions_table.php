<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('quiz_questions', 'image_path')) {
            Schema::table('quiz_questions', function (Blueprint $table) {
                $table->string('image_path', 255)->nullable()->after('question_text');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('quiz_questions', 'image_path')) {
            Schema::table('quiz_questions', function (Blueprint $table) {
                $table->dropColumn('image_path');
            });
        }
    }
};
