cmake_minimum_required(VERSION 3.16)
project(bb_ble_v1_sdk C)

set(CMAKE_C_STANDARD 99)
set(CMAKE_C_STANDARD_REQUIRED ON)
set(CMAKE_C_EXTENSIONS OFF)

add_library(bb_ble_v1_headers INTERFACE)
target_include_directories(bb_ble_v1_headers INTERFACE ${CMAKE_CURRENT_SOURCE_DIR})

add_executable(bb_bench_and_verify bench_c99.c)
target_link_libraries(bb_bench_and_verify PRIVATE bb_ble_v1_headers m)

if(MSVC)
    target_compile_options(bb_bench_and_verify PRIVATE /W4 /WX)
else()
    target_compile_options(bb_bench_and_verify PRIVATE -O2 -Wall -Wextra -Werror)
endif()

enable_testing()
add_test(NAME bb_ble_v1_c99_verify COMMAND bb_bench_and_verify)
