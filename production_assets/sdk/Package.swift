// swift-tools-version: 5.9
// Package.swift — Swift Package Manager manifest for the BB-BLE-v1 Reference SDK.
// License: Apache-2.0 WITH RAND-Zero Patent Non-Assertion Pledge.

import PackageDescription

let package = Package(
    name: "BbBleV1Sdk",
    platforms: [
        .iOS(.v15),
        .macOS(.v12),
        .visionOS(.v1)
    ],
    products: [
        .library(
            name: "BbBleV1Sdk",
            targets: ["BbBleV1Sdk"]
        )
    ],
    targets: [
        .target(
            name: "BbBleV1Sdk",
            path: ".",
            sources: [
                "BbBleV1Decoder.swift",
                "BbBleV1Receiver.swift",
                "BbBleV1Spatial.swift"
            ]
        )
    ]
)
